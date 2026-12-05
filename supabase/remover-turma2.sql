-- Remove do banco tudo da Turma 2.0 (o jogo saiu do site em 2026-12-05).
-- Rodar uma vez no SQL Editor do Supabase. Apaga os dados: não tem volta.
do $$ declare r record; begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'turma2-rpg-tick';
  drop table if exists turma2_rpg_exp_membros, turma2_rpg_expedicoes, turma2_rpg_convites,
    turma2_rpg_jogadores, turma2_rpg_grupos, turma2_saves, turma2_maps cascade;
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 't2\_rpg\_%' or p.proname like '\_t2\_%' or p.proname = 'turma2_maps_touch')
  loop
    execute 'drop function if exists ' || r.sig || ' cascade';
  end loop;
end $$;
