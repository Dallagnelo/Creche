import { T } from './gameHelpers'

// Câmera do jogo (sem React): tamanho do canvas e zoom, seguir o boneco e transformar um toque na tela
// num ponto do mapa (na visão normal ou na 2.5D, que tem a própria conta em tiltCamera.js).

/** ajusta o canvas ao tamanho da caixa e escolhe o zoom */
export function fitZoom(view, canvas, box, room) {
  const rect = box.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  canvas.style.width = `${rect.width}px`
  canvas.style.height = `${rect.height}px`
  // zoom inteiro (pixel art sem borrar) e fixo (o jogador não muda): no computador uns 30 quadradinhos
  // de largura, tanto em tela cheia (1920x1080: 30 x 17) quanto dentro da página (uns 31 x 14);
  // no celular uns 20 de largura
  const wide = rect.width >= 700
  const base = (cols, rows) => Math.max(1, Math.floor(Math.min(canvas.width / (cols * T), canvas.height / (rows * T))))
  // dentro de casa vale o mesmo zoom de lá fora (antes era quase o dobro e o boneco ficava enorme e borrado);
  // as salas são grandes (36 x 22) para ainda encherem a tela
  const auto = wide ? base(30, 13) : base(20, 11)
  // mapa grande: nunca afasta a ponto de aparecer o fundo em volta (a faixa escura do lado);
  // casa pequena, que não enche a tela nem bem perto, continua no meio
  const cover = Math.ceil(Math.max(canvas.width / room.w, canvas.height / room.h))
  // (só lá fora: dentro de casa a sala inteira aparece, com o escuro em volta)
  view.min = cover <= (room.outdoor ? 8 : 12) ? cover : 1
  view.zoom = Math.max(view.min, Math.min(8, auto))
}

/** a câmera vai atrás do boneco com suavidade (sem tremer), como no Stardew, sem sair da sala */
export function followCamera(view, me, dt, canvas, room) {
  const z = view.zoom
  // sala menor que a tela fica no meio
  const fit = (screen, size, focus) => (size * z <= screen ? Math.round((screen - size * z) / 2) : Math.round(Math.min(0, Math.max(screen - size * z, screen / 2 - focus * z))))
  if (view.cx === null) {
    view.cx = me.px
    view.cy = me.py - 8
  }
  const follow = Math.min(1, dt * 7)
  view.cx += (me.px - view.cx) * follow
  view.cy += (me.py - 8 - view.cy) * follow
  view.ox = fit(canvas.width, room.w, view.cx)
  view.oy = fit(canvas.height, room.h, view.cy)
}

/** onde o toque/clique caiu no mapa (em pixels do jogo) */
export function screenToWorld(event, canvas, view, cam) {
  const rect = canvas.getBoundingClientRect()
  const dpr = canvas.width / rect.width
  const sx = (event.clientX - rect.left) * dpr
  const sy = (event.clientY - rect.top) * dpr
  if (cam) return cam.toWorld(sx, sy)
  return [(sx - view.ox) / view.zoom, (sy - view.oy) / view.zoom]
}
