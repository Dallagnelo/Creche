// Carro que faz o retorno na rotatória (sem React).
// A avenida da Cidade das Flores não atravessa o mapa: ela termina numa rotatória. O carro que vem pela
// faixa de baixo (indo para a direita) abre para a beira da rotatória, dá a volta no canteiro do meio
// (sentido anti-horário, como no Brasil) e volta pela faixa de cima. Quando sai pela borda oeste (para o
// Centro), ele "volta" a entrar pela faixa de baixo. Assim os carros nunca somem no meio da rua.
//
// volta (vem do mapa, já montado em compile.js): { cx, cy, r, d, u, e, fd, fe }
//   cx, cy: meio da rotatória (px); r: raio da volta (px, medido no meio do carro)
//   d, u, e: chaves dos desenhos indo para a direita, para cima e para a esquerda
//   fd, fe: linha do pé na faixa de quem vai para a direita e de quem vai para a esquerda

const APPROACH = 150 // px antes do meio da rotatória em que o carro começa a abrir para a beira

const ease = (t) => t * t * (3 - 2 * t)

/** meio (y) do carro na faixa dele, abrindo para a beira da rotatória perto dela */
function laneCenter(car, spr, v, room) {
  const right = car.speed > 0
  const lane = (right ? v.fd : v.fe) - room.sprites[right ? v.d : v.e][3] / 2
  const edge = right ? v.cy + v.r : v.cy - v.r
  const mid = car.x + spr[2] / 2
  const t = Math.max(0, Math.min(1, (mid - (v.cx - APPROACH)) / APPROACH))
  return lane + (edge - lane) * ease(t)
}

/** anda um quadro com o carro de retorno; devolve true se ele estava fazendo a curva (aí não freia) */
export function moveTurningCar(car, room, dt) {
  const v = car.volta
  const speed = Math.abs(car.speed)
  if (car.arc != null) {
    car.arc -= (speed / v.r) * dt // ângulo: de baixo (π/2) passando pela direita (0) até em cima (-π/2)
    if (car.arc <= -Math.PI / 2) {
      car.arc = null
      car.speed = -speed
      car.name = v.e
    } else {
      car.name = car.arc > Math.PI / 4 ? v.d : car.arc > -Math.PI / 4 ? v.u : v.e
    }
    const a = Math.max(car.arc ?? -Math.PI / 2, -Math.PI / 2)
    const spr = room.sprites[car.name]
    const mx = v.cx + v.r * Math.cos(a)
    const my = v.cy + v.r * Math.sin(a)
    car.x = mx - spr[2] / 2
    car.fy = Math.round(my + spr[3] / 2)
    return true
  }
  const spr = room.sprites[car.name]
  car.fy = Math.round(laneCenter(car, spr, v, room) + spr[3] / 2)
  if (car.speed > 0 && car.x + spr[2] / 2 >= v.cx) {
    car.arc = Math.PI / 2 // chegou embaixo do canteiro: começa a volta
    return true
  }
  // saiu para o oeste (vai para o Centro): entra de novo pela faixa de baixo, indo para a direita
  if (car.speed < 0 && car.x < -120 - spr[2]) {
    car.speed = speed
    car.name = v.d
    car.x = -120 - room.sprites[v.d][2]
    car.fy = v.fd
  }
  return false
}
