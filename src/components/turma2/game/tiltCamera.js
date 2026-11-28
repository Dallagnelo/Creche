import { T } from './gameHelpers'

// Visão 2.5D (teste, por enquanto só na Enseada da Maré): o chão vira um plano inclinado, com perspectiva
// (o que está longe fica menor), e o que fica de pé (gente, bichos, árvores, casas) continua em pé, como
// uma placa virada para a câmera, no tamanho da distância. A arte é a mesma dos pacotes; só muda a câmera.
// Conta usada: o chão gira em volta da linha do meio por ANG e a câmera fica a DIST alturas de tela dele.
export const TILT = { ang: 0.72, dist: 1.6, focoY: 0.6 }
export const TILT_MAPS = new Set() // era a Enseada (mapa apagado em 2026-11-28); ponha o código do mapa aqui para testar
const KEY = 't2-visao-25d'

/** a escolha do jogador fica guardada só neste navegador (se der) */
export function loadTiltPref() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
export function saveTiltPref(on) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    // sem armazenamento (aba anônima): só não lembra da próxima vez
  }
}


/**
 * Monta a câmera inclinada do quadro. v = quanto um ponto do chão está "para longe" do centro (em pixels do
 * jogo); s = o tamanho dele na tela (1 no centro, menor longe, maior perto).
 */
export function makeTiltCam(canvas, view, room) {
  const W = canvas.width
  const H = canvas.height
  const z = view.zoom
  const sin = Math.sin(TILT.ang)
  const cos = Math.cos(TILT.ang)
  const Z0 = (TILT.dist * H) / z
  const Yc = H * TILT.focoY // o boneco fica um pouco abaixo do meio: dá para ver mais longe na frente
  const vAt = (sy) => {
    const ys = (sy - Yc) / z
    return (-ys * Z0) / (ys * sin + Z0 * cos)
  }
  const vTop = vAt(0)
  const vBot = vAt(H)
  const sTop = Z0 / (Z0 + vTop * sin)
  // segue o boneco sem mostrar o que fica fora do mapa embaixo; lá em cima a borda do mapa pode descer até
  // 30% da tela (ali aparece o céu com névoa), senão perto do topo o boneco ficaria pequenininho lá longe
  const cy = Math.min(room.h + vBot, Math.max(vAt(H * 0.3), view.cy))
  const half = W / 2 / (sTop * z) // lá longe a tela "vê" mais largo
  const cx = half * 2 >= room.w ? room.w / 2 : Math.max(half, Math.min(room.w - half, view.cx))
  const scale = (wy) => Z0 / (Z0 + (cy - wy) * sin)
  const rowY = (wy) => {
    const v = cy - wy
    return Yc - v * cos * scale(wy) * z
  }
  return {
    W,
    H,
    z,
    cx,
    cy,
    top: cy - vTop,
    bottom: cy - vBot,
    scale,
    rowY,
    /** onde um ponto do chão aparece na tela (e o tamanho lá) */
    project(wx, wy) {
      const s = scale(wy)
      return { x: W / 2 + (wx - cx) * s * z, y: rowY(wy), s }
    },
    /** prepara o ctx para desenhar algo de pé com o pé na linha fy (o desenho usa as coordenadas do mapa) */
    at(ctx, fy) {
      const k = scale(fy) * z
      ctx.setTransform(k, 0, 0, k, W / 2 - cx * k, rowY(fy) - fy * k)
    },
    /** o contrário: um ponto da tela (em pixels do canvas) vira um ponto do chão */
    toWorld(sx, sy) {
      const v = vAt(Math.max(1, sy))
      const wy = cy - v
      return [cx + (sx - W / 2) / (scale(wy) * z), wy]
    },
  }
}

/** o chão do mapa num canvas do tamanho do mapa (1 pixel do jogo = 1 pixel), refeito a cada quadro */
const grounds = new WeakMap()
export function groundCanvas(room) {
  let c = grounds.get(room)
  if (!c) {
    c = document.createElement('canvas')
    c.width = room.w
    c.height = room.h
    grounds.set(room, c)
  }
  const g = c.getContext('2d')
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = false
  g.clearRect(0, 0, c.width, c.height)
  return c
}

/** desenha o chão inclinado: cada linha do mapa vira uma faixa da tela, mais fina e estreita quanto mais longe */
export function drawTiltGround(ctx, cam, ground) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.imageSmoothingEnabled = false
  const top = Math.max(0, Math.floor(cam.top))
  const bottom = Math.min(ground.height, Math.ceil(cam.bottom))
  let y = top
  while (y < bottom) {
    const Y0 = cam.rowY(y)
    let n = 1
    // lá longe várias linhas cabem em 1 pixel da tela: junta numa faixa só (menos desenho, sem buracos)
    while (y + n < bottom && cam.rowY(y + n) - Y0 < 1) n += 1
    const Y1 = cam.rowY(y + n)
    const k = cam.scale(y + n / 2) * cam.z
    const x0 = Math.max(0, Math.floor(cam.cx - cam.W / 2 / k) - 1)
    const x1 = Math.min(ground.width, Math.ceil(cam.cx + cam.W / 2 / k) + 1)
    const top0 = Math.floor(Y0)
    ctx.drawImage(ground, x0, y, x1 - x0, n, cam.W / 2 + (x0 - cam.cx) * k, top0, (x1 - x0) * k, Math.ceil(Y1) - top0)
    y += n
  }
}

/** sombra redonda no chão, embaixo de quem anda (no 2.5D ela "prende" o boneco ao chão inclinado) */
export function drawShadows(g, { me, npcs, peers }) {
  g.fillStyle = 'rgba(20, 24, 40, 0.28)'
  const blob = (x, y, rx) => {
    g.beginPath()
    g.ellipse(x, y, rx, rx * 0.42, 0, 0, Math.PI * 2)
    g.fill()
  }
  blob(me.px, me.py - 1, 6)
  for (const n of npcs) {
    if (!n.img || n.hidden) continue
    blob(n.fx * T + T / 2, (n.fy + 1) * T - 2, n.bicho ? Math.max(6, (n.fw ?? 16) * 0.32) : 6)
  }
  for (const p of peers.values()) if (p.img && p.px !== null) blob(p.px, p.py - 1, 6)
}

const SKY = 'rgb(206, 226, 238)'
/** céu atrás da borda de cima do mapa (só aparece perto do topo) */
export function drawSky(ctx, cam) {
  const edge = cam.rowY(0)
  if (edge <= 0) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const g = ctx.createLinearGradient(0, 0, 0, edge)
  g.addColorStop(0, 'rgb(150, 196, 232)')
  g.addColorStop(1, SKY)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, cam.W, Math.ceil(edge) + 1)
}

/** a borda de cima do mapa some numa névoa, em vez de terminar seca */
export function drawEdgeFog(ctx, cam) {
  const edge = cam.rowY(0)
  if (edge <= -cam.H * 0.1) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const h = cam.H * 0.1
  const g = ctx.createLinearGradient(0, edge, 0, edge + h)
  g.addColorStop(0, SKY)
  g.addColorStop(1, 'rgba(206, 226, 238, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, edge - 1, cam.W, h + 1)
}

/** névoa clara lá longe (em cima da tela): dá a sensação de distância */
export function drawHaze(ctx, cam, dark) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const g = ctx.createLinearGradient(0, 0, 0, cam.H * 0.5)
  const a = 0.32 * (1 - Math.min(0.8, dark))
  g.addColorStop(0, `rgba(214, 232, 255, ${a})`)
  g.addColorStop(1, 'rgba(214, 232, 255, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, cam.W, cam.H * 0.5)
}
