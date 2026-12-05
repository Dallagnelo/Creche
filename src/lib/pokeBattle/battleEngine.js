// Motor da batalha Pokémon: só funções puras, sem React e sem rede.
// O estado é um objeto simples (cabe em JSON) e o sorteio usa uma semente guardada nele.
// Assim, no futuro, dois jogadores podem rodar o mesmo turno em cada celular (via Supabase)
// e chegar exatamente no mesmo resultado: basta trocar as escolhas de golpe.
import { effectText, typeMultiplier } from './typeChart'

export const LEVEL = 50

// ------------------------------------------------------------------ sorteio com semente (mulberry32)
function nextRandom(seed) {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed: (seed + 0x6d2b79f5) | 0 }
}
/** Gerador que anda na semente do estado; no fim, `rng.seed` é a semente nova. */
function makeRng(seed) {
  const rng = { seed }
  rng.next = () => {
    const r = nextRandom(rng.seed)
    rng.seed = r.seed
    return r.value
  }
  return rng
}

// ------------------------------------------------------------------ montar os lutadores
// Fórmula dos jogos no nível 50, com IV máximo e sem EV: dá números parecidos com os de um jogo de verdade.
const calcHp = (base) => Math.floor(((2 * base + 31) * LEVEL) / 100) + LEVEL + 10
const calcStat = (base) => Math.floor(((2 * base + 31) * LEVEL) / 100) + 5

/** Transforma os dados da PokéAPI (getPokemon + golpes) num lutador pronto. */
export function makeFighter(poke, moves) {
  const base = Object.fromEntries(poke.stats.map((s) => [s.key, s.value]))
  const hp = calcHp(base.hp ?? 50)
  return {
    id: poke.id,
    name: poke.name,
    types: poke.types,
    maxHp: hp,
    hp,
    stats: {
      attack: calcStat(base.attack ?? 50),
      defense: calcStat(base.defense ?? 50),
      spAttack: calcStat(base['special-attack'] ?? 50),
      spDefense: calcStat(base['special-defense'] ?? 50),
      speed: calcStat(base.speed ?? 50),
    },
    moves: moves.map((m) => ({ ...m, ppLeft: m.pp })),
  }
}

/** Começa uma batalha entre o lado A (jogador) e o lado B (computador ou outro jogador). */
export function createBattle(a, b, seed = Math.floor(Math.random() * 2 ** 31)) {
  return { a, b, seed, turn: 1, winner: null, log: [{ text: `Começou a batalha: ${a.name} contra ${b.name}!` }] }
}

// ------------------------------------------------------------------ um ataque
function attack(state, from, to, moveIndex, rng, log) {
  const user = state[from]
  const target = state[to]
  const move = user.moves[moveIndex]
  move.ppLeft = Math.max(0, move.ppLeft - 1)
  log.push({ side: from, text: `${user.name} usou ${move.name}!` })

  if (move.accuracy != null && rng.next() * 100 >= move.accuracy) {
    log.push({ side: from, text: 'Mas errou!' })
    return
  }
  const mult = typeMultiplier(move.type, target.types)
  if (mult === 0) {
    log.push({ side: from, text: effectText(0) })
    return
  }
  const physical = move.damageClass === 'physical'
  const atk = physical ? user.stats.attack : user.stats.spAttack
  const def = physical ? target.stats.defense : target.stats.spDefense
  const crit = rng.next() < 1 / 16
  const stab = user.types.includes(move.type) ? 1.5 : 1 // golpe do mesmo tipo do Pokémon bate mais forte
  const roll = 0.85 + rng.next() * 0.15
  const baseDamage = Math.floor(Math.floor((Math.floor((2 * LEVEL) / 5 + 2) * move.power * atk) / def) / 50) + 2
  const damage = Math.max(1, Math.floor(baseDamage * stab * mult * roll * (crit ? 1.5 : 1)))

  // como nos jogos: primeiro o aviso (crítico, efetivo), depois o PS desce
  if (crit) log.push({ side: from, text: 'Golpe crítico!' })
  const eff = effectText(mult)
  if (eff) log.push({ side: from, text: eff })
  target.hp = Math.max(0, target.hp - damage)
  log.push({ side: from, hit: to, damage, hpAfter: target.hp, text: `${target.name} perdeu ${damage} PS.` })
}

/** Quem ataca primeiro: o mais rápido; empate é no sorteio. */
function order(state, rng) {
  const sa = state.a.stats.speed
  const sb = state.b.stats.speed
  if (sa !== sb) return sa > sb ? ['a', 'b'] : ['b', 'a']
  return rng.next() < 0.5 ? ['a', 'b'] : ['b', 'a']
}

/**
 * Resolve um turno com a escolha de golpe dos dois lados ({ a: índice, b: índice }).
 * Devolve um estado novo (não mexe no antigo) e os textos do turno em `turnLog`.
 */
export function resolveTurn(prev, choices) {
  if (prev.winner) return prev
  const state = structuredClone(prev)
  const rng = makeRng(state.seed)
  const log = []
  for (const side of order(state, rng)) {
    const other = side === 'a' ? 'b' : 'a'
    if (state[side].hp <= 0) continue
    attack(state, side, other, choices[side], rng, log)
    if (state[other].hp <= 0) {
      log.push({ side: other, text: `${state[other].name} desmaiou!` })
      state.winner = side
      break
    }
  }
  state.seed = rng.seed
  state.turn += 1
  state.log = [...state.log, ...log]
  state.turnLog = log
  return state
}

// ------------------------------------------------------------------ computador
/** Escolha do computador: quase sempre o golpe que mais machuca, às vezes um qualquer (para não ficar previsível). */
export function cpuChoice(state, side = 'b') {
  const me = state[side]
  const foe = state[side === 'a' ? 'b' : 'a']
  const usable = me.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.ppLeft > 0)
  if (usable.length === 0) return 0
  if (Math.random() < 0.25) return usable[Math.floor(Math.random() * usable.length)].i
  const score = ({ m }) =>
    m.power * typeMultiplier(m.type, foe.types) * (me.types.includes(m.type) ? 1.5 : 1) * ((m.accuracy ?? 100) / 100)
  return usable.reduce((best, cur) => (score(cur) > score(best) ? cur : best)).i
}
