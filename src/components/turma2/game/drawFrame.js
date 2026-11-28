import { sprinklerSince, wetToday } from '../../../lib/turma2/economy'
import { drawTilled } from '../../../lib/turma2/autotile'
import { moveVehicles, standingList, drawStanding, drawObject } from './drawStanding'
import { drawGhostScare, drawCineDim, drawTarget, drawOverlays, drawFade, drawGrid } from './drawOverlays'
import { drawSeason, drawNight } from './drawNight'
import { groundCanvas, drawTiltGround, drawShadows, drawHaze, drawSky, drawEdgeFog } from './tiltCamera'

// Desenha um quadro do mapa (chão, peças, gente, bichos, noite, efeitos). Recebe tudo o que precisa a cada quadro.
// cam (só na visão 2.5D): o chão é desenhado num canvas do tamanho do mapa e depois inclinado na tela;
// o que fica de pé é desenhado em pé, do tamanho da distância (place).
export function drawFrame(d) {
  const { ctx, canvas, heroRef, floor, objs, z, view, now, room, saveRef, clock, gridRef, cam } = d
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height) // fora da sala: o fundo da página aparece
  const hero = heroRef.current
  if (!floor || !objs || !hero) return
  ctx.imageSmoothingEnabled = false
  const flat = () => ctx.setTransform(z, 0, 0, z, view.ox, view.oy)
  const place = cam ? (fy) => cam.at(ctx, fy) : flat
  const time = now / 1000
  const today = clock.day
  const myPlots = saveRef.current.horta?.[room.code] ?? {}
  const f = { ...d, hero, time, today, myPlots }

  // chão: no 2.5D vai para o canvas do mapa (g); na visão normal direto na tela
  let g = ctx
  let ground = null
  if (cam) {
    ground = groundCanvas(room)
    g = ground.getContext('2d')
    g.drawImage(floor, 0, 0)
  } else {
    flat()
    // sombra suave em volta da sala, para ela "flutuar" sobre o fundo
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 24 * z
    ctx.shadowOffsetY = 6 * z
    ctx.drawImage(floor, 0, 0)
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
  }
  f.crops = drawGround(g, f)
  moveVehicles(f)
  const list = standingList(f, !!cam)
  if (cam) {
    // no 2.5D as peças "no chão" (deque, tapete), as sombras, o alvo e a grade deitam junto com o chão
    for (const o of room.objects) if (o[8]) drawObject(g, o, f)
    drawShadows(g, f)
    drawTarget(g, f)
    if (gridRef.current) drawGrid(g, room)
    drawSky(ctx, cam)
    drawTiltGround(ctx, cam, ground)
    drawEdgeFog(ctx, cam)
  }
  drawStanding(ctx, place, list, f)
  if (cam) drawHaze(ctx, cam, d.light.dark)
  drawGhostScare(ctx, place, f)
  drawCineDim(ctx, place, f)
  drawSeason(ctx, f)
  drawNight(ctx, f)
  if (!cam) {
    flat()
    drawTarget(ctx, f)
  }
  drawOverlays(ctx, place, f)
  drawFade(ctx, f)
  if (!cam && gridRef.current) {
    flat()
    drawGrid(ctx, room)
  }
}

/** o chão que muda: telão do cinema, mar e água animados e a terra arada da horta. Devolve as plantas. */
function drawGround(ctx, { room, cine, sea, waters, time, tiles, myPlots, hortaSet, today }) {
  if (room.telao) {
    // a tela do cinema (o vídeo do YouTube aparece por cima dela): moldura escura e a tela branca quando desligada
    const [sx, sy, sw, sh] = room.telao
    ctx.fillStyle = '#0b0c12'
    ctx.fillRect(sx - 5, sy - 4, sw + 10, sh + 9)
    ctx.fillStyle = '#2a2d3a'
    ctx.fillRect(sx - 3, sy - 2, sw + 6, sh + 5)
    if (cine?.st.yt) {
      ctx.fillStyle = '#000'
      ctx.fillRect(sx, sy, sw, sh)
    } else {
      const g = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, 4, sx + sw / 2, sy + sh / 2, sw * 0.6)
      g.addColorStop(0, '#f4f2ff')
      g.addColorStop(1, '#bdbccc')
      ctx.fillStyle = g
      ctx.fillRect(sx, sy, sw, sh)
      ctx.fillStyle = 'rgba(40, 40, 60, 0.55)'
      ctx.font = 'bold 9px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('CINE PLANETA', sx + sw / 2, sy + sh / 2 - 2)
      ctx.font = '6px sans-serif'
      ctx.fillText('escolha o filme no projetor lá atrás', sx + sw / 2, sy + sh / 2 + 9)
    }
  }
  if (sea && room.sea) {
    const f = Math.floor(time * room.sea.fps) % room.sea.frames
    ctx.drawImage(sea, 0, f * room.sea.h, room.w, room.sea.h, 0, room.sea.y, room.w, room.sea.h)
  }
  for (const w of waters) {
    if (!w.img) continue
    const f = Math.floor(time * w.fps) % w.frames
    ctx.drawImage(w.img, 0, f * w.h, w.w, w.h, w.x, w.y, w.w, w.h)
  }
  // horta: a terra arada (molhada se regou hoje); as plantas entram na lista de quem fica de pé
  const crops = []
  if (!tiles) return crops
  const tilled = (x, y) => !!myPlots[`${x},${y}`]
  for (const [k, plot] of Object.entries(myPlots)) {
    if (!hortaSet.has(k)) continue
    const [px, py] = k.split(',').map(Number)
    const since = sprinklerSince(myPlots, k)
    if (plot.irrigador === undefined) drawTilled(ctx, tiles, tilled, px, py, wetToday(plot, today, since))
    if (plot.planta) crops.push([px, py, plot, since])
    if (plot.irrigador !== undefined) crops.push([px, py, plot, null, true])
  }
  return crops
}
