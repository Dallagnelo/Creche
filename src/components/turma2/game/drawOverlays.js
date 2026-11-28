import { sprinklerSince, wetToday, CROPS, BENS } from '../../../lib/turma2/economy'
import { T } from './gameHelpers'

// O que vai por cima de tudo: susto do fantasma, placa da plantação, alvo da ferramenta, efeitos, marcadores,
// balões de fala, escurecer da troca de mapa e a grade de onde dá para andar. place(fy) prepara o ctx para
// um ponto com o pé na linha fy (no 2.5D o tamanho muda com a distância).

/** a linha do pé de uma atividade (o fundo dos quadradinhos dela) */
const actFoot = (a) => (Math.max(...(a.cells ?? [[0, 0]]).map((c) => c[1])) + 1) * T

export function drawGhostScare(ctx, place, { isNight, room, ghostAway, me }) {
  if (!isNight) return
  for (const a of room.anims ?? []) {
    if (a[8] !== 'n' || ghostAway(a[11])) continue
    const gx = a[0] + a[3] / 2
    const gy = a[1] + a[4]
    if (Math.abs(gx - me.px) < 30 && Math.abs(gy - me.py) < 30) {
      place(gy)
      ctx.font = 'bold 9px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#e8fff8'
      ctx.fillRect(gx - 24, a[1] - 4, 48, 13)
      ctx.fillStyle = '#063'
      ctx.fillText('BUUU!', gx, a[1] + 6)
    }
  }
}

export function drawCineDim(ctx, place, { room, cine }) {
  if (room.telao && cine?.st.yt) {
    const [sx, sy, sw, sh] = room.telao
    place(room.h)
    ctx.fillStyle = 'rgba(4, 4, 12, 0.55)'
    ctx.fillRect(0, 0, room.w, sy - 5)
    ctx.fillRect(0, sy + sh + 5, room.w, room.h - sy - sh - 5)
    ctx.fillRect(0, sy - 5, sx - 5, sh + 10)
    ctx.fillRect(sx + sw + 5, sy - 5, room.w - sx - sw - 5, sh + 10)
  }
}

/** alvo da ferramenta (o quadradinho da frente ou o do mouse), quando tem algo na mão que se usa no chão */
export function drawTarget(ctx, { saveRef, jobRef, target, myPlots, hortaSet, room, today }) {
  const s = saveRef.current
  const key = s.hot[s.sel]
  const id = key && s.inv.find((it) => it.key === key)?.bem
  const b = id && BENS[id]
  if (b && (b.tipo === 'ferramenta' || b.tipo === 'semente') && id !== 'panela' && id !== 'caixa' && !jobRef.current) {
    const [tx, ty] = target()
    const k = `${tx},${ty}`
    const plot = myPlots[k]
    const ok =
      id === 'enxada' ? hortaSet.has(k) && !plot : id === 'regador' ? !!plot && plot.irrigador === undefined && !wetToday(plot, today, sprinklerSince(myPlots, k)) : id === 'vara' ? !!room.wet?.has(k) : !!plot && !plot.planta
    ctx.strokeStyle = ok ? 'rgba(255, 246, 210, 0.95)' : 'rgba(255, 120, 100, 0.55)'
    ctx.lineWidth = 1
    ctx.strokeRect(tx * T + 0.5, ty * T + 0.5, T - 1, T - 1)
    if (ok) {
      ctx.fillStyle = 'rgba(255, 246, 210, 0.16)'
      ctx.fillRect(tx * T + 1, ty * T + 1, T - 2, T - 2)
    }
  }
}

export function drawOverlays(ctx, place, d) {
  const { signsAtlas, jobRef, target, myPlots, libRef, time, effects, room, broken, shopIcon, saveRef, npcs, drawBubble, me, peers } = d
  if (signsAtlas && !jobRef.current) {
    const [tx, ty] = target()
    const plot = myPlots[`${tx},${ty}`]
    const crop = plot?.planta && CROPS[plot.planta]
    const r = crop?.placa && libRef.current?.pecas?.fazenda_plantacoes?.[`sign_${crop.placa}`]
    const g = libRef.current?.pecas?.fazenda_crescimento?.[crop?.folha]
    if (r && g) {
      const bob = Math.round(Math.sin(time * 3) * 1)
      place((ty + 1) * T)
      ctx.drawImage(signsAtlas, r[0], r[1], r[2], r[3], tx * T + T / 2 - r[2] / 2, (ty + 1) * T - g[3] - 2 - r[3] - 1 + bob, r[2], r[3])
    }
  }
  for (const e of effects) {
    const k = e.t / 0.5
    place(e.y)
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + e.x
      const r = 2 + k * 7
      ctx.fillStyle = e.kind === 'agua' ? `rgba(120, 190, 255, ${1 - k})` : e.kind === 'colher' ? `rgba(255, 246, 180, ${1 - k})` : `rgba(110, 72, 40, ${1 - k})`
      ctx.fillRect(Math.round(e.x + Math.cos(ang) * r), Math.round(e.y + Math.sin(ang) * r * 0.6 - k * (e.kind === 'agua' ? -3 : 4)), 2, 2)
    }
  }
  // marcadores das atividades (por cima de tudo, até à noite): o que quebrou, as lojas e o destino da entrega
  for (const a of room.acts ?? []) {
    const bob = Math.round(Math.sin(time * 3 + a.cx) * 1.5)
    place(actFoot(a))
    if (a.tipo === 'conserto' && broken(a)) {
      const bx = Math.round(a.cx)
      const by = a.top - 6 + bob
      ctx.fillStyle = '#ffd166'
      ctx.beginPath()
      ctx.arc(bx, by, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#3a2a00'
      ctx.fillRect(bx - 0.75, by - 3, 1.5, 4)
      ctx.fillRect(bx - 0.75, by + 2, 1.5, 1.5)
    } else if (a.tipo === 'loja' && shopIcon) ctx.drawImage(shopIcon, Math.round(a.cx - 6), a.top - 14 + bob, 12, 11)
  }
  const ent = saveRef.current.entrega
  if (ent && ent.mapa === room.code) {
    const n = ent.para.tipo === 'npc' ? npcs.find((x) => x.id === ent.para.id) : null
    const dest = n ? { x: n.fx * T + T / 2, y: n.fy * T - T - 8, foot: (n.fy + 1) * T } : (() => {
      const a = (room.acts ?? []).find((x) => x.id === ent.para.id)
      return a && { x: a.cx, y: a.top - 4, foot: actFoot(a) }
    })()
    if (dest) {
      place(dest.foot)
      const by = Math.round(dest.y - 10 + Math.abs(Math.sin(time * 4)) * -5)
      ctx.fillStyle = '#ff8a3d'
      ctx.beginPath()
      ctx.moveTo(dest.x - 6, by)
      ctx.lineTo(dest.x + 6, by)
      ctx.lineTo(dest.x, by + 8)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#fffaf0'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }
  // balão de fala de quem está perto
  // quem tem algo para falar mostra um balãozinho; a conversa aparece embaixo (Turma2Hud)
  for (const n of npcs) {
    if (!n.fala || !n.img || n.hidden) continue
    place((n.fy + 1) * T)
    if (n.bicho) {
      if (!n.near) continue
      ctx.font = 'bold 7px sans-serif'
      ctx.textAlign = 'center'
      const bx = Math.round(n.fx * T + T / 2)
      const by = Math.round((n.fy + 1) * T - n.fh - 2)
      const w = ctx.measureText(n.fala).width + 8
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(Math.round(bx - w / 2), by - 10, Math.round(w), 11)
      ctx.fillStyle = '#3b2419'
      ctx.fillText(n.fala, bx, by - 2)
      continue
    }
    const bx = Math.round(n.fx * T + T / 2)
    const by = Math.round(n.fy * T - T - 6 + (n.talk ? 0 : Math.sin(time * 4 + n.hx) * 1.2))
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(bx - 5, by - 6, 10, 7)
    ctx.beginPath()
    ctx.moveTo(bx - 2, by + 1)
    ctx.lineTo(bx + 2, by + 1)
    ctx.lineTo(bx, by + 3)
    ctx.fill()
    ctx.fillStyle = n.talk ? '#0b6b5c' : '#060b14'
    for (let d = 0; d < 3; d += 1) ctx.fillRect(bx - 3 + d * 2.5, by - 3, 1.2, 1.2)
  }
  // emotes e falas do chat (você, os outros e os NPCs)
  place(me.py)
  drawBubble(me.px, me.py - 32, me.bubble, time)
  for (const p of peers.values()) {
    if (p.px === null) continue
    place(p.py)
    drawBubble(p.px, p.py - 42, p.bubble, time)
  }
  for (const n of npcs) {
    if (n.hidden || !n.bubble) continue
    place((n.fy + 1) * T)
    drawBubble(n.fx * T + T / 2, (n.fy + 1) * T - (n.fh ?? 32) - 4, n.bubble, time)
  }
}

export function drawFade(ctx, { fade, canvas }) {
  if (fade <= 0) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = `rgba(5, 8, 16, ${fade})`
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}

/** grade de onde dá para andar (verde) e onde não dá (vermelho) */
export function drawGrid(ctx, room) {
  ctx.globalAlpha = 0.35
  room.walk.forEach((line, y) => {
    for (let x = 0; x < line.length; x += 1) {
      ctx.fillStyle = line[x] === '.' ? '#3ddc84' : '#ff4d4d'
      ctx.fillRect(x * T + 1, y * T + 1, T - 2, T - 2)
    }
  })
  ctx.globalAlpha = 1
}
