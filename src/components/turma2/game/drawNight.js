// Clima e luz por cima do mapa: neve/folhas nas estações e o escuro da noite com as luzes acesas.
// cam (só no 2.5D) diz onde cada luz aparece na tela; sem cam vale a câmera normal (z, view).

export function drawSeason(ctx, { room, clock, canvas, z, time }) {
  if (!(room.outdoor && (clock.season === 'Inverno' || clock.season === 'Outono'))) return
  const winter = clock.season === 'Inverno'
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  if (winter) {
    ctx.fillStyle = 'rgba(200, 225, 255, 0.18)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  const W = canvas.width
  const H = canvas.height
  const n = winter ? 150 : 26
  const px = Math.max(2, Math.round(z * 1.5))
  for (let i = 0; i < n; i++) {
    const seed = (i * 9301 + 49297) % 233280
    const sp = winter ? 18 + (seed % 23) : 26 + (seed % 17) // velocidade (px por segundo, em pixels do jogo)
    const y = ((seed * 7 + time * sp * z) % (H + 40)) - 20
    const x = ((seed * 13) % W) + Math.sin(time * 0.8 + i) * 10 * z * 0.5
    if (winter) {
      ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.55)'
      ctx.fillRect(Math.round(x), Math.round(y), px, px)
    } else {
      ctx.fillStyle = ['#d9822b', '#c4561f', '#e3b341'][i % 3]
      ctx.fillRect(Math.round(x), Math.round(y), px * 2, px)
    }
  }
}

export function drawNight(ctx, { light, shade, canvas, z, view, room, time, cam }) {
  // cada luz no lugar dela da tela: no 2.5D fica do tamanho da distância
  const spot = (c, ly) => (cam ? cam.at(c, ly) : c.setTransform(z, 0, 0, z, view.ox, view.oy))
  if (light.dark > 0.01 || light.dusk > 0.01) {
    const night = light.dark > 0.3
    const lit = Math.min(1, light.dark / 0.6) // quanto as luzes aparecem
    if (shade.width !== canvas.width || shade.height !== canvas.height) {
      shade.width = canvas.width
      shade.height = canvas.height
    }
    const sctx = shade.getContext('2d')
    sctx.setTransform(1, 0, 0, 1, 0, 0)
    sctx.globalCompositeOperation = 'source-over'
    sctx.clearRect(0, 0, shade.width, shade.height)
    sctx.fillStyle = `rgba(6, 10, 38, ${light.dark})`
    sctx.fillRect(0, 0, shade.width, shade.height)
    if (light.dusk > 0.01) {
      sctx.fillStyle = `rgba(150, 60, 30, ${light.dusk})`
      sctx.fillRect(0, 0, shade.width, shade.height)
    }
    sctx.globalCompositeOperation = 'destination-out'
    for (const [lx, ly, r] of room.lights ?? []) {
      spot(sctx, ly)
      const flick = 1 + Math.sin(time * 3 + lx) * 0.04
      const g = sctx.createRadialGradient(lx, ly, 0, lx, ly, r * flick)
      g.addColorStop(0, `rgba(0,0,0,${0.95 * lit})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      sctx.fillStyle = g
      sctx.fillRect(lx - r, ly - r, r * 2, r * 2)
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(shade, 0, 0)
    ctx.globalCompositeOperation = 'lighter'
    for (const [lx, ly, r, color] of room.lights ?? []) {
      spot(ctx, ly)
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.7)
      g.addColorStop(0, `rgba(${color},${0.32 * lit})`)
      g.addColorStop(1, `rgba(${color},0)`)
      ctx.fillStyle = g
      ctx.fillRect(lx - r, ly - r, r * 2, r * 2)
    }
    if (night && room.beacon) {
      // o farol varrendo o mar
      const [bx, by] = room.beacon
      const ang = time * 0.9
      spot(ctx, by)
      ctx.save()
      ctx.translate(bx, by)
      ctx.rotate(ang)
      const g = ctx.createLinearGradient(0, 0, 420, 0)
      g.addColorStop(0, 'rgba(255,240,180,0.35)')
      g.addColorStop(1, 'rgba(255,240,180,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(420, -46)
      ctx.lineTo(420, 46)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}
