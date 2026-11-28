import { useEffect, useRef } from 'react'

// Junta teclado (WASD / setas, espaço pula, Q/E giram a câmera, C comemora, J bate, K defende)
// e o toque num ref só.
// É um ref (e não estado) porque o jogo lê isso 60 vezes por segundo sem redesenhar o React.
export default function useControles() {
  const ref = useRef({ x: 0, y: 0, toque: null, teclas: new Set(), pular: false, festa: false, giro: 0, atacar: false, defender: false })

  useEffect(() => {
    const c = ref.current
    const mapa = { KeyW: 'f', ArrowUp: 'f', KeyS: 't', ArrowDown: 't', KeyA: 'e', ArrowLeft: 'e', KeyD: 'd', ArrowRight: 'd' }
    const recalcula = () => {
      if (c.toque) return
      const t = c.teclas
      c.x = (t.has('d') ? 1 : 0) - (t.has('e') ? 1 : 0)
      c.y = (t.has('f') ? 1 : 0) - (t.has('t') ? 1 : 0)
    }
    const desce = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      if (mapa[e.code]) {
        c.teclas.add(mapa[e.code])
        recalcula()
        e.preventDefault()
      } else if (e.code === 'Space') {
        c.pular = true
        e.preventDefault()
      } else if (e.code === 'KeyJ' || e.code === 'KeyF') c.atacar = true
      else if (e.code === 'KeyK' || e.code === 'ShiftLeft') c.defender = true
      else if (e.code === 'KeyC') c.festa = true
      else if (e.code === 'KeyQ') c.giro += 1
      else if (e.code === 'KeyE') c.giro -= 1
    }
    const sobe = (e) => {
      if (e.code === 'KeyK' || e.code === 'ShiftLeft') c.defender = false
      if (mapa[e.code]) {
        c.teclas.delete(mapa[e.code])
        recalcula()
      }
    }
    // se a janela perde o foco com tecla apertada, o boneco não fica andando sozinho
    const solta = () => {
      c.defender = false
      c.teclas.clear()
      recalcula()
    }
    window.addEventListener('keydown', desce)
    window.addEventListener('keyup', sobe)
    window.addEventListener('blur', solta)
    return () => {
      window.removeEventListener('keydown', desce)
      window.removeEventListener('keyup', sobe)
      window.removeEventListener('blur', solta)
    }
  }, [])

  return ref
}
