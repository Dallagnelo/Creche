import { useRef, useState } from 'react'

// Controle de toque: um "analógico" que se arrasta com o dedo. Escreve direto no ref dos controles.
const RAIO = 48

export default function Joystick({ controles }) {
  const base = useRef(null)
  const [pino, setPino] = useState([0, 0])

  const atualiza = (e) => {
    const r = base.current.getBoundingClientRect()
    let dx = e.clientX - (r.left + r.width / 2)
    let dy = e.clientY - (r.top + r.height / 2)
    const d = Math.hypot(dx, dy)
    if (d > RAIO) {
      dx = (dx / d) * RAIO
      dy = (dy / d) * RAIO
    }
    setPino([dx, dy])
    const c = controles.current
    c.x = dx / RAIO
    c.y = -dy / RAIO
  }
  const comeca = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    controles.current.toque = e.pointerId
    atualiza(e)
  }
  const move = (e) => {
    if (controles.current.toque === e.pointerId) atualiza(e)
  }
  const termina = (e) => {
    const c = controles.current
    if (c.toque !== e.pointerId) return
    c.toque = null
    c.x = 0
    c.y = 0
    setPino([0, 0])
  }

  return (
    <div
      ref={base}
      className="m3d-stick"
      onPointerDown={comeca}
      onPointerMove={move}
      onPointerUp={termina}
      onPointerCancel={termina}
      aria-label="Analógico: arraste para andar"
      role="application"
    >
      <span className="m3d-stick-pino" style={{ transform: `translate(${pino[0]}px, ${pino[1]}px)` }} />
    </div>
  )
}
