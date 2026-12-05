import { TILE, WALL_ROWS, WALL_TOP, itemRect } from '../../lib/room'
import { spriteOf } from '../../lib/roomDraw'

// "Luz nova" da sala (teste só do admin): iluminação por hora do dia, luz entrando pelas janelas,
// sombras suaves e poeirinha no ar. Tudo é efeito em código por cima dos sprites do pack, sem arte nova.
// Pensado para o celular: o mapa de luz é desenhado em meia resolução e as sombras usam uma imagem pronta.

// Cores da luz ambiente ao longo do dia (hora → cor que multiplica a sala, cor do sol, força do sol, força das lâmpadas)
const KEYS = [
  { h: 0, amb: [78, 88, 150], sun: [150, 180, 255], sunK: 0.18, lampK: 1 },
  { h: 5, amb: [90, 96, 155], sun: [150, 180, 255], sunK: 0.16, lampK: 1 },
  { h: 6.5, amb: [228, 196, 196], sun: [255, 190, 150], sunK: 0.5, lampK: 0.45 },
  { h: 9, amb: [250, 238, 220], sun: [255, 236, 190], sunK: 0.55, lampK: 0.3 },
  { h: 15, amb: [252, 242, 228], sun: [255, 240, 200], sunK: 0.5, lampK: 0.3 },
  { h: 17.3, amb: [255, 214, 176], sun: [255, 170, 90], sunK: 0.7, lampK: 0.4 },
  { h: 18.6, amb: [196, 160, 190], sun: [255, 130, 120], sunK: 0.35, lampK: 0.75 },
  { h: 19.5, amb: [92, 100, 160], sun: [150, 180, 255], sunK: 0.2, lampK: 1 },
  { h: 24, amb: [78, 88, 150], sun: [150, 180, 255], sunK: 0.18, lampK: 1 },
]
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))

/** Hora local em horas com fração (ou a hora escolhida pelo admin para conferir). */
export function ambienceHour(override) {
  if (Number.isFinite(override)) return override
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60
}
export const isNightHour = (h) => h >= 19 || h < 6

/** Luz do momento: cores e forças interpoladas entre os horários acima. */
export function lightAt(hour) {
  const h = ((hour % 24) + 24) % 24
  const i = Math.max(0, KEYS.findIndex((k) => k.h > h) - 1)
  const a = KEYS[i]
  const b = KEYS[i + 1] ?? a
  const k = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h)
  return {
    hour: h,
    amb: mix(a.amb, b.amb, k),
    sun: mix(a.sun, b.sun, k),
    sunK: a.sunK + (b.sunK - a.sunK) * k,
    lampK: a.lampK + (b.lampK - a.lampK) * k,
    // de manhã o sol vem da esquerda (feixe vai para a direita); à tarde, o contrário
    slant: h >= 6 && h < 19 ? (12.5 - h) / 6 : 0.15,
  }
}

// imagem de sombra pronta (elipse esfumada), reaproveitada para todos os móveis e pessoas
let shadowImg = null
function shadowSprite() {
  if (shadowImg) return shadowImg
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 32
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(32, 16, 0, 32, 16, 32)
  grad.addColorStop(0, 'rgba(22,12,6,1)')
  grad.addColorStop(0.55, 'rgba(22,12,6,0.55)')
  grad.addColorStop(1, 'rgba(22,12,6,0)')
  g.setTransform(1, 0, 0, 0.5, 0, 0)
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  shadowImg = c
  return c
}

/** Sombra suave (elipse esfumada) centrada em cx, cy. */
export function softShadow(ctx, cx, cy, rx, ry, alpha) {
  ctx.globalAlpha = alpha
  ctx.drawImage(shadowSprite(), cx - rx, cy - ry, rx * 2, ry * 2)
  ctx.globalAlpha = 1
}

/** Sombra embaixo de um móvel: mais larga que a base e um pouco para o lado oposto da luz. */
export function furnitureShadow(ctx, item, light) {
  const r = itemRect(item, spriteOf(item))
  const base = (item.y + item.h) * TILE
  const tall = Math.min(1.6, r.h / 24)
  softShadow(ctx, r.x + r.w / 2 - light.slant * 5 * tall, base + 1, r.w / 2 + 4, 4 + tall * 2.5, 0.5)
}

/** Sombra de uma pessoa (ou bichinho) com os pés em footX, footY. */
export function personShadow(ctx, footX, footY, light, w = 7) {
  softShadow(ctx, footX - light.slant * 2, footY + 0.5, w + 1, 3, 0.55)
}

/** Faixa escura no pé da parede (o chão "encosta" na parede, dá profundidade). */
export function wallShade(ctx, W) {
  const y = WALL_ROWS * TILE
  const g = ctx.createLinearGradient(0, y, 0, y + 12)
  g.addColorStop(0, 'rgba(20,10,4,0.28)')
  g.addColorStop(1, 'rgba(20,10,4,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, y, W, 12)
}

// de onde vem a luz de cada tela (cor) quando não tem "glow" no catálogo
const SCREEN_LIGHT = { tv: [110, 170, 255], teletv: [150, 180, 255], pc: [94, 234, 212], arcade: [160, 110, 255], fire: [255, 150, 60], fish: [90, 200, 255], jukebox: [255, 120, 200], disco: [255, 200, 255], lava: [200, 110, 255] }
const parseRgb = (color) => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color ?? '')
  return m ? [+m[1], +m[2], +m[3]] : [255, 200, 120]
}

/** Lista de luzes da sala neste quadro: lâmpadas, lareira, telas e janelas. */
function lightsOf(scene, isOn, light, time, night) {
  const out = []
  scene.furniture.forEach((item, i) => {
    const flick = 1 + Math.sin(time * 9 + i) * 0.04 + Math.sin(time * 23 + i * 2) * 0.03
    if (item.glow && isOn(item)) {
      const fire = item.act === 'fire'
      out.push({ x: item.glow.x, y: item.glow.y + (item.wall ? 10 : 6), r: (item.glow.size ?? 36) * (night ? 2.3 : 1.5), rgb: parseRgb(item.glow.color), k: (0.45 + light.lampK * 0.75) * (fire ? flick * 1.1 : 1) })
    } else if (item.screen && SCREEN_LIGHT[item.screen.kind] && isOn(item)) {
      const s = item.screen
      out.push({ x: s.x + s.w / 2, y: s.y + s.h + 4, r: Math.max(24, s.w * 1.4) * (night ? 1.8 : 1.2), rgb: SCREEN_LIGHT[s.kind], k: 0.35 + light.lampK * 0.35 })
    }
    if (item.sprite === 'window') {
      const r = itemRect(item, spriteOf(item))
      out.push({ x: r.x + r.w / 2, y: r.y + r.h, r: 60, rgb: light.sun, k: light.sunK * 0.8 })
    }
  })
  return out
}

// mapa de luz em meia resolução (barato no celular); reaproveitado entre quadros
let lightCanvas = null
const LM = 0.5
function lightMap(W, H, light, lights, beams) {
  const w = Math.ceil(W * LM)
  const h = Math.ceil((H + WALL_TOP) * LM)
  if (!lightCanvas) lightCanvas = document.createElement('canvas')
  if (lightCanvas.width !== w || lightCanvas.height !== h) {
    lightCanvas.width = w
    lightCanvas.height = h
  }
  const g = lightCanvas.getContext('2d')
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = 'source-over'
  // luz ambiente: mais clara perto da parede (de onde vem a luz) e um pouco mais escura embaixo
  const fade = g.createLinearGradient(0, 0, 0, h)
  fade.addColorStop(0, `rgb(${light.amb.join(',')})`)
  fade.addColorStop(1, `rgb(${light.amb.map((v) => Math.round(v * 0.84)).join(',')})`)
  g.fillStyle = fade
  g.fillRect(0, 0, w, h)
  g.setTransform(LM, 0, 0, LM, 0, WALL_TOP * LM)
  g.globalCompositeOperation = 'lighter'
  lights.forEach((l) => {
    const grad = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r)
    const [r, gg, b] = l.rgb
    grad.addColorStop(0, `rgba(${r},${gg},${b},${Math.min(1, l.k)})`)
    grad.addColorStop(0.45, `rgba(${r},${gg},${b},${Math.min(1, l.k) * 0.4})`)
    grad.addColorStop(1, `rgba(${r},${gg},${b},0)`)
    g.fillStyle = grad
    g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2)
  })
  // a mancha de sol no chão também ilumina (o mapa de luz clareia ali)
  beams.forEach((p) => {
    g.fillStyle = `rgba(${light.sun.join(',')},${light.sunK * 0.5})`
    g.beginPath()
    p.floor.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.fill()
  })
  return lightCanvas
}

/** Feixes de luz das janelas: um "raio" que desce até o chão e a mancha da janela no piso. */
function beamsOf(scene, light) {
  const floorY = WALL_ROWS * TILE
  return scene.furniture
    .filter((item) => item.sprite === 'window')
    .map((item) => {
      const r = itemRect(item, spriteOf(item))
      const x0 = r.x + 3
      const x1 = r.x + r.w - 3
      const top = r.y + 3
      const bot = r.y + r.h - 3
      const drop = floorY - bot + 34 // até onde a mancha chega no chão
      const dx = light.slant * 26
      const floor = [[x0 + dx, floorY + 6], [x1 + dx, floorY + 6], [x1 + dx * 1.8, floorY + drop], [x0 + dx * 1.8, floorY + drop]]
      return { x0, x1, top, bot, dx, floorY, drop, floor }
    })
}

function drawBeams(ctx, beams, light, time) {
  if (!beams.length || light.sunK < 0.05) return
  const [r, g, b] = light.sun
  ctx.globalCompositeOperation = 'screen'
  beams.forEach((p) => {
    // raio de luz (bem fraquinho e "respirando")
    const k = light.sunK * (0.85 + Math.sin(time * 0.7) * 0.15)
    const grad = ctx.createLinearGradient(0, p.top, 0, p.floorY + p.drop)
    grad.addColorStop(0, `rgba(${r},${g},${b},${0.4 * k})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(p.x0, p.top)
    ctx.lineTo(p.x1, p.top)
    ctx.lineTo(p.x1 + p.dx * 1.8 + 6, p.floorY + p.drop)
    ctx.lineTo(p.x0 + p.dx * 1.8 - 6, p.floorY + p.drop)
    ctx.closePath()
    ctx.fill()
    // mancha da janela no chão (com a cruz do caixilho)
    ctx.fillStyle = `rgba(${r},${g},${b},${0.55 * k})`
    ctx.beginPath()
    p.floor.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.fill()
  })
  ctx.globalCompositeOperation = 'source-over'
}

/** Poeirinha flutuando: nos feixes de sol de dia, e perto das luzes à noite. */
function drawDust(ctx, st, W, H, beams, lights, light, dt) {
  const want = 26
  st.dust ??= []
  const areas = light.sunK > 0.3 && beams.length ? beams.map((p) => ({ x: (p.x0 + p.x1) / 2 + p.dx, y: p.floorY, rx: 16, ry: 30 })) : lights.slice(0, 6).map((l) => ({ x: l.x, y: l.y, rx: l.r * 0.4, ry: l.r * 0.3 }))
  if (!areas.length) return
  while (st.dust.length < want) {
    const a = areas[Math.floor(Math.random() * areas.length)]
    st.dust.push({ x: a.x + (Math.random() * 2 - 1) * a.rx, y: a.y + (Math.random() * 2 - 1) * a.ry, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, t: 0, life: 4 + Math.random() * 5 })
  }
  const [r, g, b] = light.sunK > 0.3 ? [255, 246, 220] : [255, 226, 170]
  ctx.globalCompositeOperation = 'lighter'
  st.dust = st.dust.filter((d) => {
    d.t += dt
    d.x += (d.vx + Math.sin(d.t * 1.3 + d.y) * 1.5) * dt
    d.y += d.vy * dt
    const a = Math.sin((d.t / d.life) * Math.PI) * 0.55
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`
    ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1)
    return d.t < d.life && d.x > 0 && d.x < W && d.y > -WALL_TOP && d.y < H
  })
  ctx.globalCompositeOperation = 'source-over'
}

/**
 * Desenha a luz da sala por cima de tudo (depois dos móveis e pessoas, antes dos textos).
 * hole: retângulo do telão com vídeo (fica de fora, o vídeo aparece por um buraco no canvas).
 */
export function drawAmbience(ctx, { st, scene, isOn, light, W, H, dt, hole }) {
  const night = isNightHour(light.hour)
  const lights = lightsOf(scene, isOn, light, st.time, night)
  const beams = night ? [] : beamsOf(scene, light)
  ctx.save()
  if (hole) {
    ctx.beginPath()
    ctx.rect(0, -WALL_TOP, W, H + WALL_TOP)
    ctx.rect(hole.x, hole.y, hole.w, hole.h)
    ctx.clip('evenodd')
  }
  drawBeams(ctx, beams, light, st.time)
  // mapa de luz multiplicado: escurece o que está longe das luzes (à noite, bem mais)
  const map = lightMap(W, H, light, lights, beams)
  ctx.globalCompositeOperation = 'multiply'
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(map, 0, -WALL_TOP, W, H + WALL_TOP)
  ctx.imageSmoothingEnabled = false
  ctx.globalCompositeOperation = 'source-over'
  drawDust(ctx, st, W, H, beams, lights, light, dt)
  ctx.restore()
}
