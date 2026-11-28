// Dados do mapa 3D de teste: uma ilha pequena com lago, trilha, casas, árvores e um acampamento.
// Tudo em "metros" do mundo (1 = um passo do boneco). Sem React: só dados e contas.
// Os nomes em `modelo` são os nós "M_<nome>" de public/mapa3d/cenario.glb (ver scripts/mapa3d-modelos.mjs).

/** Raio da ilha de grama; fora disso é areia e depois mar. */
export const RAIO_ILHA = 22
export const RAIO_AREIA = 25
/** O boneco não passa deste raio (para não entrar no mar). */
export const RAIO_ANDAVEL = 24

/** Escala dos modelos da Kenney: o Nature Kit vem pequeno (árvore com ~1,5) e as casas com 1x1 de base. */
export const ESCALA_NATUREZA = 2.6
export const ESCALA_CASA = 4.5

/** Lago no meio-norte da ilha. */
export const LAGO = { x: -6, z: -7, r: 4.5 }

/** Trilha de terra: pontos ligados em linha reta, da praia até as casas. */
export const TRILHA = [
  [0, 23],
  [0, 12],
  [3, 4],
  [8, -2],
  [9, -10],
]

/** Casas (base quadrada de ESCALA_CASA). `giro` vira a frente para a trilha. */
export const CASAS = [
  { modelo: 'building-small-a', x: 13, z: -3, giro: -Math.PI / 2 },
  { modelo: 'building-small-c', x: 9, z: -15.5, giro: 0 },
  { modelo: 'building-small-b', x: 14.5, z: -10, giro: -Math.PI / 2 },
  { modelo: 'building-small-d', x: -12, z: 8, giro: Math.PI / 2 },
]

/** Peças soltas colocadas à mão: acampamento, placa, canoa na praia e vitórias-régias no lago. */
export const EXTRAS = [
  { modelo: 'tent_detailedOpen', x: -8, z: 15, giro: 0.6, colide: 1.4 },
  { modelo: 'campfire_stones', x: -5.5, z: 13, giro: 0, colide: 0.7 },
  { modelo: 'log', x: -4, z: 12, giro: 1.2, colide: 0.5 },
  { modelo: 'log', x: -6.8, z: 11.3, giro: -0.3, colide: 0.5 },
  { modelo: 'stump_round', x: -3.6, z: 14.2, giro: 0, colide: 0.4 },
  { modelo: 'sign', x: 1.8, z: 19, giro: -0.4, colide: 0.35 },
  { modelo: 'canoe', x: 6, z: 23.2, giro: 1.1, colide: 0, escala: 3 },
  { modelo: 'lily_large', x: LAGO.x + 1.5, z: LAGO.z + 1, giro: 0, colide: 0, y: 0.08 },
  { modelo: 'lily_large', x: LAGO.x - 2, z: LAGO.z - 1, giro: 1, colide: 0, y: 0.08 },
  { modelo: 'lily_large', x: LAGO.x + 0.3, z: LAGO.z - 2.4, giro: 2, colide: 0, y: 0.08 },
]

const MODELOS_ARVORE = ['tree_default', 'tree_oak', 'tree_detailed', 'tree_fat', 'tree_pineRoundA', 'tree_pineTallA', 'tree_pineDefaultA']
const MODELOS_PEDRA = ['stone_largeA', 'stone_largeC', 'stone_smallA']
const MODELOS_CHAO = ['flower_redA', 'flower_yellowA', 'flower_purpleA', 'plant_bush', 'plant_bushLarge', 'grass', 'grass_large', 'mushroom_red', 'mushroom_tanGroup']

// Gerador de números "aleatórios" sempre igual, para o mapa não mudar a cada visita
function sementeira(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function distSegmento(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax
  const dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

/** Distância até a trilha (usada para não pôr árvore em cima dela). */
export function distTrilha(x, z) {
  let min = Infinity
  for (let i = 0; i < TRILHA.length - 1; i++) min = Math.min(min, distSegmento(x, z, TRILHA[i], TRILHA[i + 1]))
  return min
}

const livre = (x, z, folga) =>
  Math.hypot(x - LAGO.x, z - LAGO.z) > LAGO.r + 1.5 &&
  distTrilha(x, z) > 2 &&
  CASAS.every((c) => Math.hypot(x - c.x, z - c.z) > ESCALA_CASA * 0.75 + folga) &&
  EXTRAS.every((e) => Math.hypot(x - e.x, z - e.z) > 1.5 + folga)

// Espalha peças pela ilha fugindo do lago, da trilha, das casas e do acampamento
function espalhar(qtd, seed, distMin, modelos, folga = 1) {
  const rnd = sementeira(seed)
  const itens = []
  let tentativas = 0
  while (itens.length < qtd && tentativas < 3000) {
    tentativas++
    const ang = rnd() * Math.PI * 2
    const raio = Math.sqrt(rnd()) * (RAIO_ILHA - 1.5)
    const x = Math.cos(ang) * raio
    const z = Math.sin(ang) * raio
    if (!livre(x, z, folga)) continue
    if (itens.some((o) => Math.hypot(o.x - x, o.z - z) < distMin)) continue
    itens.push({ x, z, escala: 0.85 + rnd() * 0.4, giro: rnd() * Math.PI * 2, modelo: modelos[Math.floor(rnd() * modelos.length)] })
  }
  return itens
}

export const ARVORES = espalhar(44, 7, 2.4, MODELOS_ARVORE)
export const PEDRAS = espalhar(12, 99, 3, MODELOS_PEDRA)
export const PLANTAS = espalhar(55, 3, 0.9, MODELOS_CHAO, 0)

/** Onde o boneco começa: na trilha, perto da praia, olhando para o norte. */
export const INICIO = { x: 0, z: 16 }

/** Raio do corpo do boneco para as colisões. */
export const RAIO_BONECO = 0.35

/** Obstáculos: círculos (r) ou caixas giradas (meia = metade do lado). */
export const OBSTACULOS = [
  { x: LAGO.x, z: LAGO.z, r: LAGO.r - 0.3 },
  ...ARVORES.map((a) => ({ x: a.x, z: a.z, r: 0.35 * a.escala })),
  ...PEDRAS.map((p) => ({ x: p.x, z: p.z, r: (p.modelo === 'stone_smallA' ? 0.4 : 1) * p.escala })),
  ...EXTRAS.filter((e) => e.colide).map((e) => ({ x: e.x, z: e.z, r: e.colide })),
  ...CASAS.map((c) => ({ x: c.x, z: c.z, meia: ESCALA_CASA / 2, giro: c.giro })),
]

// Empurra o ponto para fora de uma caixa girada (conta feita no "espaço" da caixa)
function saiDaCaixa(px, pz, o) {
  const cos = Math.cos(o.giro)
  const sin = Math.sin(o.giro)
  const dx = px - o.x
  const dz = pz - o.z
  const lx = dx * cos - dz * sin
  const lz = dx * sin + dz * cos
  const cx = Math.max(-o.meia, Math.min(o.meia, lx))
  const cz = Math.max(-o.meia, Math.min(o.meia, lz))
  const ex = lx - cx
  const ez = lz - cz
  const d = Math.hypot(ex, ez)
  if (d >= RAIO_BONECO) return [px, pz]
  if (d < 0.0001) {
    // centro dentro da caixa: sai pelo lado mais perto
    const fx = o.meia - Math.abs(lx)
    const fz = o.meia - Math.abs(lz)
    const nlx = fx < fz ? Math.sign(lx || 1) * (o.meia + RAIO_BONECO) : lx
    const nlz = fx < fz ? lz : Math.sign(lz || 1) * (o.meia + RAIO_BONECO)
    return [o.x + nlx * cos + nlz * sin, o.z - nlx * sin + nlz * cos]
  }
  const nlx = cx + (ex / d) * RAIO_BONECO
  const nlz = cz + (ez / d) * RAIO_BONECO
  return [o.x + nlx * cos + nlz * sin, o.z - nlx * sin + nlz * cos]
}

/**
 * Tenta mover de (x,z) para (nx,nz). Se bater, desliza pelo obstáculo em vez de travar.
 * Serve igual para todo jogador (pensando no multijogador: cada um calcula o seu).
 */
export function mover(x, z, nx, nz) {
  let px = nx
  let pz = nz
  for (const o of OBSTACULOS) {
    if (o.meia) {
      ;[px, pz] = saiDaCaixa(px, pz, o)
      continue
    }
    const dx = px - o.x
    const dz = pz - o.z
    const d = Math.hypot(dx, dz)
    const min = o.r + RAIO_BONECO
    if (d < min && d > 0.0001) {
      px = o.x + (dx / d) * min
      pz = o.z + (dz / d) * min
    }
  }
  const d = Math.hypot(px, pz)
  if (d > RAIO_ANDAVEL) {
    px = (px / d) * RAIO_ANDAVEL
    pz = (pz / d) * RAIO_ANDAVEL
  }
  return [px, pz]
}
