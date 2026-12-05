import { useEffect } from 'react'
import { TILE, WALL_TOP } from '../../lib/room'

/** Tamanho da sala: ocupa a largura disponível sem passar da altura da tela; no celular rola para o lado. */
export function useRoomResize({ wrapRef, stageRef, canvasRef, stateRef, setStageH }) {
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return undefined
    const st = stateRef.current
    const resize = () => {
      const scene = st.scene
      if (!scene) return
      const W = scene.cols * TILE
      const H = scene.rows * TILE
      const stage = stageRef.current
      const width = stage ? stage.clientWidth : wrap.clientWidth - 6 // área da sala (sem as bordas e sem o catálogo)
      const big = document.fullscreenElement === wrap || wrap.classList.contains('is-fullscreen')
      const chrome = (wrap.querySelector('.room-bar')?.offsetHeight ?? 0) + (wrap.querySelector('.room-chat')?.offsetHeight ?? 0)
      const maxH = big ? window.innerHeight - chrome - 40 : Math.max(360, window.innerHeight * 0.74)
      const fullH = H + WALL_TOP // altura desenhada de verdade (com a faixa extra de parede)
      // decorando no celular a sala fica menor, para ver quase tudo de uma vez
      const scale = st.decorating && width < 600 ? Math.max(1.6, width / W) : width < 600 ? 2.2 : Math.max(2, Math.min(width / W, maxH / fullH))
      st.scale = scale
      const canvas = canvasRef.current
      if (canvas) {
        const cw = Math.round(W * scale)
        const ch = Math.round(fullH * scale)
        // só mexe no canvas se o tamanho mudou de verdade (mudar o tamanho apaga o desenho)
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw
          canvas.height = ch
          canvas.style.width = `${cw}px`
          canvas.style.height = `${ch}px`
          setStageH(ch)
        }
      }
    }
    st.resize = resize
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(wrap)
    if (stageRef.current) observer.observe(stageRef.current)
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])
}
