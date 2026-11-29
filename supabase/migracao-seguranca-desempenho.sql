-- =====================================================================
-- Segurança e desempenho do banco (avisos do painel "Advisors" do Supabase)
--
-- Como usar: Supabase > SQL Editor > New query > cole este arquivo > Run.
-- Pode rodar mais de uma vez sem quebrar. Não muda nenhum dado, só permissões,
-- regras de acesso e índices.
--
-- 1. Funções "SECURITY DEFINER" (rodam com poder de dono) não podem ser chamadas
--    por quem não fez login. O site exige login para tudo, então ninguém perde nada.
-- 2. Funções sem search_path fixo ganham um (evita que alguém troque o esquema).
-- 3. Regras de acesso: auth.uid() vira (select auth.uid()), que o banco calcula
--    uma vez por consulta em vez de uma vez por linha.
-- 4. Regras duplicadas ("dono" + "admin") viram uma só: "dono OU admin".
-- 5. Índices nas ligações entre tabelas (chaves estrangeiras) que não tinham.
-- =====================================================================

-- 1. Funções SECURITY DEFINER: fora do alcance de quem não fez login ------------
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.prorettype = 'trigger'::regtype as is_trigger, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.is_trigger or f.proname in ('purge_expired_events', 't2_rpg_tick') then
      -- Gatilhos e tarefas do cron: o banco chama sozinho, ninguém chama pelo site.
      execute format('revoke execute on function %s from authenticated', f.sig);
    else
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;

-- 2. search_path fixo -------------------------------------------------------------
alter function public.rate_limit() set search_path = public;
alter function public.suggestions_guard_resolved() set search_path = public;
alter function public._when_label(date, time without time zone) set search_path = public;
alter function public.poke_ids_ok(integer[]) set search_path = public;
alter function public.poke_day() set search_path = public;
alter function public.poke_day_start() set search_path = public;

-- 3. auth.uid() calculado uma vez por consulta --------------------------------------
do $$
declare
  p record;
  q text;
  c text;
  sql text;
begin
  for p in
    select tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') || coalesce(with_check, '')) ~ 'auth\.uid\(\)'
      and (coalesce(qual, '') || coalesce(with_check, '')) !~* 'select auth\.uid\(\)'
  loop
    q := replace(p.qual, 'auth.uid()', '(select auth.uid())');
    c := replace(p.with_check, 'auth.uid()', '(select auth.uid())');
    sql := format('alter policy %I on public.%I', p.policyname, p.tablename);
    if q is not null then sql := sql || format(' using (%s)', q); end if;
    if c is not null then sql := sql || format(' with check (%s)', c); end if;
    execute sql;
  end loop;
end $$;

-- 4. Regras duplicadas: "dono" + "admin" viram uma só --------------------------------
-- Cada linha: tabela, regra do dono, regra do admin, comando.
do $$
declare
  r record;
  own_q text;
  own_c text;
  sql text;
begin
  for r in
    select * from (values
      ('event_attendees', 'attendees_delete_own',     'event_attendees_admin_delete', 'DELETE'),
      ('events',          'events_delete_own',        'events_admin_delete',          'DELETE'),
      ('events',          'events_update_own',        'events_admin_update',          'UPDATE'),
      ('game_comments',   'game_comments_delete_own', 'game_comments_admin_delete',   'DELETE'),
      ('game_photos',     'game_photos_delete',       'game_photos_admin_delete',     'DELETE'),
      ('game_ratings',    'game_ratings_delete_own',  'game_ratings_admin_delete',    'DELETE'),
      ('game_ratings',    'game_ratings_update_own',  'game_ratings_admin_update',    'UPDATE'),
      ('games',           'games_delete_own',         'games_admin_delete',           'DELETE'),
      ('games',           'games_update_own',         'games_admin_update',           'UPDATE'),
      ('movie_comments',  'movie_comments_delete_own','movie_comments_admin_delete',  'DELETE'),
      ('movies',          'movies_delete_own',        'movies_admin_delete',          'DELETE'),
      ('post_images',     'post_images_delete_own',   'post_images_admin_delete',     'DELETE'),
      ('posts',           'posts_delete_own',         'posts_admin_delete',           'DELETE'),
      ('posts',           'posts_update_own',         'posts_admin_update',           'UPDATE'),
      ('ratings',         'ratings_delete_own',       'ratings_admin_delete',         'DELETE'),
      ('ratings',         'ratings_update_own',       'ratings_admin_update',         'UPDATE'),
      ('suggestions',     'suggestions_delete_own',   'suggestions_admin_delete',     'DELETE'),
      ('suggestions',     'suggestions_update_own',   'suggestions_admin_update',     'UPDATE')
    ) as t(tabela, dono, admin, cmd)
  loop
    -- Só junta se as duas ainda existem (assim dá para rodar de novo sem estragar).
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = r.tabela and policyname = r.admin) then
      continue;
    end if;
    select qual, with_check into own_q, own_c
    from pg_policies where schemaname = 'public' and tablename = r.tabela and policyname = r.dono;
    if not found then continue; end if;

    sql := format('alter policy %I on public.%I using ((%s) or (select public.is_admin()))', r.dono, r.tabela, own_q);
    if r.cmd = 'UPDATE' then
      sql := sql || format(' with check ((%s) or (select public.is_admin()))', coalesce(own_c, own_q));
    end if;
    execute sql;
    execute format('drop policy %I on public.%I', r.admin, r.tabela);
  end loop;
end $$;

-- 5. Índices nas chaves estrangeiras que não tinham ---------------------------------
do $$
declare
  fk record;
  nome text;
begin
  for fk in
    select c.conrelid::regclass as tabela, cl.relname as tabela_nome, c.conname,
           array_agg(a.attname order by k.ord) as cols
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
    cross join lateral unnest(c.conkey) with ordinality as k(attnum, ord)
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
    where c.contype = 'f' and n.nspname = 'public'
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] <@ c.conkey
      )
    group by c.conrelid, cl.relname, c.conname
  loop
    nome := left(fk.tabela_nome || '_' || array_to_string(fk.cols, '_') || '_idx', 63);
    execute format('create index if not exists %I on %s (%s)', nome, fk.tabela,
      (select string_agg(format('%I', col), ', ') from unnest(fk.cols) as col));
  end loop;
end $$;
