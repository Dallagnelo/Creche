// Golpes de batalha vindos da PokéAPI. Cada Pokémon tem dezenas de golpes; aqui escolhemos 4 que causam dano,
// dando preferência aos do mesmo tipo dele e a tipos diferentes entre si. Fica tudo em cache no navegador.
import { cached, getJson, prettyName } from './pokeapi'

const MAX_CANDIDATES = 18
const FALLBACK = { key: 'tackle', name: 'Investida', type: 'normal', power: 40, accuracy: 100, pp: 35, damageClass: 'physical' }

const moveName = (data) =>
  data.names?.find((n) => n.language?.name === 'pt-br')?.name ??
  data.names?.find((n) => n.language?.name === 'en')?.name ??
  prettyName(data.name)

function getMove(slug) {
  return cached(`move:${slug}`, async () => {
    const data = await getJson(`/move/${slug}`)
    return {
      key: data.name,
      name: moveName(data),
      type: data.type?.name ?? 'normal',
      power: data.power ?? 0,
      accuracy: data.accuracy ?? null, // null = nunca erra
      pp: data.pp ?? 10,
      damageClass: data.damage_class?.name ?? 'status',
    }
  })
}

/** Golpes que o Pokémon aprende subindo de nível, do nível mais alto para o mais baixo (os mais fortes primeiro). */
function levelUpMoves(poke) {
  const best = new Map()
  for (const m of poke.moves) {
    for (const v of m.version_group_details) {
      if (v.move_learn_method?.name !== 'level-up') continue
      best.set(m.move.name, Math.max(best.get(m.move.name) ?? 0, v.level_learned_at))
    }
  }
  const sorted = [...best.entries()].sort((x, y) => y[1] - x[1]).map(([slug]) => slug)
  return sorted.length ? sorted : poke.moves.map((m) => m.move.name)
}

/** Escolhe 4 golpes: o melhor de cada tipo do Pokémon e depois os mais fortes, sem repetir tipo se der. */
function pickFour(moves, types) {
  const damaging = moves.filter((m) => m.damageClass !== 'status' && m.power > 0 && m.power <= 150)
  damaging.sort((x, y) => y.power - x.power)
  const chosen = []
  for (const t of types) {
    const hit = damaging.find((m) => m.type === t && !chosen.includes(m))
    if (hit) chosen.push(hit)
  }
  for (const m of damaging) {
    if (chosen.length >= 4) break
    if (!chosen.includes(m) && !chosen.some((c) => c.type === m.type)) chosen.push(m)
  }
  for (const m of damaging) {
    if (chosen.length >= 4) break
    if (!chosen.includes(m)) chosen.push(m)
  }
  return chosen.length ? chosen.slice(0, 4) : [FALLBACK]
}

/** Os 4 golpes de batalha de um Pokémon. */
export function getBattleMoves(id, types) {
  return cached(`bm:${id}`, async () => {
    const poke = await getJson(`/pokemon/${id}`)
    const slugs = levelUpMoves(poke).slice(0, MAX_CANDIDATES)
    const moves = (await Promise.all(slugs.map((s) => getMove(s).catch(() => null)))).filter(Boolean)
    return pickFour(moves, types)
  })
}
