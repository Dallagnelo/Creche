// Lê a PLANTA e monta tudo que o jogo e o desenho precisam: chão, paredes, tochas, peças,
// onde nasce cada um e as colisões. Só contas, sem React (no multijogador o servidor pode usar igual).
import { LADO, PLANTA } from './planta'

const ALTURA = PLANTA.length
const LARGURA = PLANTA[0].length

/** Centro de um quadrado em metros. x cresce para o leste, z para o sul. */
export const centro = (col, lin) => ({ x: col * LADO, z: lin * LADO })
const celula = (col, lin) => (lin < 0 || lin >= ALTURA || col < 0 || col >= LARGURA ? '#' : PLANTA[lin][col])
const MOB_DA_LETRA = { m: 'soldado', r: 'ladino', w: 'mago' }
const ehChao = (col, lin) => celula(col, lin) !== '#'

const VIZINHOS = [
  { dc: 0, dl: -1, giro: 0 }, // norte
  { dc: 0, dl: 1, giro: Math.PI }, // sul
  { dc: 1, dl: 0, giro: -Math.PI / 2 }, // leste
  { dc: -1, dl: 0, giro: Math.PI / 2 }, // oeste
]

function montar() {
  const chao = []
  const paredes = []
  const tochas = []
  const pilares = []
  const espinhos = []
  const baus = []
  const spawns = []
  let inicio = null
  let porta = null
  let chefe = null
  let ouro = null

  for (let lin = 0; lin < ALTURA; lin++) {
    for (let col = 0; col < LARGURA; col++) {
      const ch = celula(col, lin)
      if (ch === '#') continue
      const { x, z } = centro(col, lin)
      // chão: variações para não ficar repetido (sempre iguais para a mesma casa)
      const sorte = (col * 7 + lin * 13) % 11
      chao.push({ x, z, modelo: ch === 'x' ? null : sorte === 0 ? 'floor_tile_large_rocks' : sorte < 3 ? 'floor_dirt_large' : 'floor_tile_large', giro: ((col + lin) % 4) * (Math.PI / 2) })

      // parede em cada lado que encosta em pedra
      for (const v of VIZINHOS) {
        if (ehChao(col + v.dc, lin + v.dl)) continue
        const p = { x: x + v.dc * (LADO / 2), z: z + v.dl * (LADO / 2), giro: v.giro, nx: -v.dc, nz: -v.dl }
        // umas paredes com detalhe e uma tocha a cada poucas paredes
        const n = paredes.length
        p.modelo = n % 9 === 4 ? 'wall_cracked' : n % 13 === 7 ? 'wall_shelves' : n % 17 === 3 ? 'wall_arched' : 'wall'
        paredes.push(p)
        if (n % 4 === 1) tochas.push({ x: p.x + p.nx * 0.5, z: p.z + p.nz * 0.5, giro: Math.atan2(p.nx, p.nz) })
      }

      if (ch === 'S') inicio = { x, z, rot: Math.PI }
      else if (ch === 'D') porta = { x, z, col, lin }
      else if (ch === 'P') pilares.push({ x, z })
      else if (ch === 'x') espinhos.push({ x, z, col, lin, fase: (col + lin) % 3 })
      else if (ch === 'C') baus.push({ id: `bau-${col}-${lin}`, x, z, ouro: false })
      else if (ch === 'G') ouro = { id: 'ouro', x, z, ouro: true }
      else if (MOB_DA_LETRA[ch]) spawns.push({ id: `${ch}-${col}-${lin}`, tipo: MOB_DA_LETRA[ch], x, z })
      else if (ch === 'B') chefe = { id: 'chefe', tipo: 'chefe', x, z }
    }
  }
  return { chao, paredes, tochas, pilares, espinhos, baus: ouro ? [...baus, ouro] : baus, spawns: chefe ? [...spawns, chefe] : spawns, inicio, porta }
}

export const MUNDO = montar()

/** Peças soltas de enfeite (com colisão quando `raio`). Posições em metros, perto das paredes. */
const em = (col, lin, dx = 0, dz = 0) => ({ x: col * LADO + dx, z: lin * LADO + dz })
export const ENFEITES = [
  // sala do começo
  { modelo: 'barrel_small_stack', ...em(10, 19, -1.2, -1), raio: 0.8 },
  { modelo: 'crates_stacked', ...em(12, 21, 1.1, 1), raio: 1 },
  // oeste: refeitório
  { modelo: 'table_long_decorated_A', ...em(2, 14, 0, 0), giro: Math.PI / 2, raio: 1.4 },
  { modelo: 'chair', ...em(1, 14, 0.4, 0), giro: -Math.PI / 2 },
  { modelo: 'barrel_large', ...em(5, 13, 0.6, -0.6), raio: 0.9 },
  { modelo: 'keg_decorated', ...em(1, 17, 0, 0.8), raio: 1.2 },
  // leste: depósito
  { modelo: 'box_stacked', ...em(21, 13, 0, -0.2), raio: 1.5 },
  { modelo: 'shelves', ...em(17, 17, -0.8, 1.2) },
  { modelo: 'trunk_large_A', ...em(21, 16, 0.6, 0), giro: -Math.PI / 2, raio: 0.9 },
  { modelo: 'barrel_small', ...em(18, 13, -1, -1), raio: 0.5 },
  // salão
  { modelo: 'rubble_half', ...em(5, 7, 0.4, -0.4), raio: 1 },
  { modelo: 'candle_triple', ...em(11, 7, -1.6, -1.6) },
  // sala do chefe
  { modelo: 'sword_shield_gold', ...em(11, 1, 0, -1.4), y: 2.4 },
  { modelo: 'coin_stack_large', ...em(10, 4, 0.2, 0.6) },
  { modelo: 'coin_stack_medium', ...em(12, 4, -0.2, 0.8) },
]

/** Bandeiras penduradas: em paredes escolhidas (índice na lista de paredes, vira para dentro). */
export const BANDEIRAS = MUNDO.paredes.filter((_, i) => i % 6 === 2).map((p, i) => ({ ...p, modelo: ['banner_patternA_red', 'banner_shield_blue', 'banner_thin_green', 'banner_triple_yellow'][i % 4] }))

const RAIO_CORPO = 0.4

/**
 * Anda de (x,z) para (nx,nz) sem entrar em pedra, pilar, enfeite ou porta fechada.
 * Testa x e z separados: assim encostar na parede desliza em vez de travar.
 */
export function criarMover(estado) {
  const bloqueado = (x, z) => {
    const col = Math.round(x / LADO)
    const lin = Math.round(z / LADO)
    for (let dc = -1; dc <= 1; dc++) {
      for (let dl = -1; dl <= 1; dl++) {
        const c = col + dc
        const l = lin + dl
        const pedra = !ehChao(c, l) || (!estado.portaAberta && MUNDO.porta && c === MUNDO.porta.col && l === MUNDO.porta.lin)
        if (!pedra) continue
        // distância do ponto até o quadrado de pedra (ou porta)
        const qx = Math.max(c * LADO - LADO / 2, Math.min(x, c * LADO + LADO / 2))
        const qz = Math.max(l * LADO - LADO / 2, Math.min(z, l * LADO + LADO / 2))
        if (Math.hypot(x - qx, z - qz) < RAIO_CORPO + 0.5) return true
      }
    }
    for (const p of MUNDO.pilares) if (Math.hypot(x - p.x, z - p.z) < 0.8 + RAIO_CORPO) return true
    for (const e of ENFEITES) if (e.raio && Math.hypot(x - e.x, z - e.z) < e.raio + RAIO_CORPO) return true
    // baús ficam 1 m para o norte do centro da casa (encostados, com a frente para o sul)
    for (const b of MUNDO.baus) if (Math.hypot(x - b.x, z - (b.z - 1)) < 0.9 + RAIO_CORPO) return true
    return false
  }
  return (x, z, nx, nz) => {
    let px = x
    let pz = z
    if (!bloqueado(nx, pz)) px = nx
    if (!bloqueado(px, nz)) pz = nz
    return [px, pz]
  }
}

/** Em que quadrado está um ponto (para os espinhos). */
export const quadrado = (x, z) => ({ col: Math.round(x / LADO), lin: Math.round(z / LADO) })

/** Um projétil (flecha, magia) bateu em algo duro? Pedra, porta fechada ou pilar. */
export function bateuNaParede(estado, x, z) {
  const { col, lin } = quadrado(x, z)
  if (!ehChao(col, lin)) return true
  if (!estado.portaAberta && MUNDO.porta && col === MUNDO.porta.col && lin === MUNDO.porta.lin) return true
  return MUNDO.pilares.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7)
}
