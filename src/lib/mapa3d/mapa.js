// Dados do mapa 3D de teste: uma ilha pequena com lago, trilha, casas e árvores.
// Tudo em "metros" do mundo (1 = um passo do boneco). Sem React: só dados e contas.

/** Raio da ilha de grama; fora disso é areia e depois mar. */
export const RAIO_ILHA = 22
export const RAIO_AREIA = 25
/** O boneco não passa deste raio (para não entrar no mar). */
export const RAIO_ANDAVEL = 24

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

/** Casas: posição, tamanho, cor da parede e do telhado, e para onde a porta olha (radianos). */
export const CASAS = [
  { x: 12, z: -4, w: 5, d: 4, h: 3, parede: '#f3e3c3', telhado: '#c4543c', giro: -Math.PI / 2 },
  { x: 7, z: -14, w: 6, d: 4.5, h: 3.2, parede: '#dfe9f2', telhado: '#3d6fb4', giro: 0 },
  { x: -12, z: 8, w: 4.5, d: 4, h: 2.8, parede: '#f6d9e0', telhado: '#8a4fa0', giro: Math.PI / 3 },
]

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

function longeDasCasas(x, z, folga) {
  return CASAS.every((c) => Math.hypot(x - c.x, z - c.z) > Math.max(c.w, c.d) / 2 + folga)
}

// Árvores e pedras espalhadas, fugindo do lago, da trilha, das casas e do centro (onde o boneco nasce)
function espalhar(qtd, seed, folga) {
  const rnd = sementeira(seed)
  const itens = []
  let tentativas = 0
  while (itens.length < qtd && tentativas < 2000) {
    tentativas++
    const ang = rnd() * Math.PI * 2
    const raio = Math.sqrt(rnd()) * (RAIO_ILHA - 1.5)
    const x = Math.cos(ang) * raio
    const z = Math.sin(ang) * raio
    if (Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 1.5) continue
    if (distTrilha(x, z) < 2) continue
    if (!longeDasCasas(x, z, 2)) continue
    if (Math.hypot(x, z - 16) < 3) continue
    if (itens.some((o) => Math.hypot(o.x - x, o.z - z) < folga)) continue
    itens.push({ x, z, escala: 0.75 + rnd() * 0.6, giro: rnd() * Math.PI * 2, tipo: rnd() < 0.35 ? 'pinheiro' : 'redonda' })
  }
  return itens
}

export const ARVORES = espalhar(46, 7, 2.2)
export const PEDRAS = espalhar(14, 99, 1.5).map((p) => ({ ...p, escala: 0.4 + p.escala * 0.4 }))
export const FLORES = espalhar(60, 3, 0.6).map((f, i) => ({ ...f, cor: ['#ffd84a', '#ff7aa8', '#ffffff', '#9fd3ff'][i % 4] }))

/** Onde o boneco começa: na trilha, perto da praia, olhando para o norte. */
export const INICIO = { x: 0, z: 16 }

/**
 * Obstáculos em círculo (x, z, raio). Casas viram vários círculos ao longo das paredes,
 * o que é simples e já basta para um teste.
 */
export const OBSTACULOS = [
  { x: LAGO.x, z: LAGO.z, r: LAGO.r - 0.3 },
  ...ARVORES.map((a) => ({ x: a.x, z: a.z, r: 0.45 * a.escala })),
  ...PEDRAS.map((p) => ({ x: p.x, z: p.z, r: 0.7 * p.escala })),
  ...CASAS.flatMap((c) => {
    const r = Math.min(c.w, c.d) / 2
    const cos = Math.cos(c.giro)
    const sin = Math.sin(c.giro)
    const longo = Math.max(c.w, c.d) / 2 - r
    const eixoW = c.w >= c.d
    // pontos ao longo do lado maior da casa
    return [-1, 0, 1].map((k) => {
      const lx = eixoW ? k * longo : 0
      const lz = eixoW ? 0 : k * longo
      return { x: c.x + lx * cos + lz * sin, z: c.z - lx * sin + lz * cos, r: r + 0.2 }
    })
  }),
]

/** Raio do corpo do boneco para as colisões. */
export const RAIO_BONECO = 0.35

/**
 * Tenta mover de (x,z) para (nx,nz). Se bater, desliza pelo obstáculo em vez de travar.
 * Serve igual para todo jogador (pensando no multijogador: cada um calcula o seu).
 */
export function mover(x, z, nx, nz) {
  let px = nx
  let pz = nz
  for (const o of OBSTACULOS) {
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
