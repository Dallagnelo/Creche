import { useState } from 'react'
import Joystick from './Joystick'
import Mapa3dCena from './Mapa3dCena'
import useControles from './useControles'

// O mapa 3D com os controles por cima: analógico e botões no celular, teclado no PC.
export default function Mapa3d() {
  const controles = useControles()
  const [tela, setTela] = useState(false)
  const girar = (k) => () => {
    controles.current.giro += k
  }
  return (
    <div className={`m3d-palco${tela ? ' is-cheia' : ''}`}>
      <Mapa3dCena controles={controles} />
      <div className="m3d-dica">PC: WASD ou setas para andar, espaço pula, Q/E giram a câmera.</div>
      <div className="m3d-botoes m3d-botoes-topo">
        <button type="button" onClick={() => setTela((v) => !v)} aria-label={tela ? 'Sair da tela cheia' : 'Tela cheia'}>
          {tela ? '✕' : '⛶'}
        </button>
      </div>
      <Joystick controles={controles} />
      <div className="m3d-botoes m3d-botoes-acao">
        <button type="button" onClick={girar(1)} aria-label="Girar câmera para a esquerda">⟲</button>
        <button type="button" onClick={girar(-1)} aria-label="Girar câmera para a direita">⟳</button>
        <button type="button" className="m3d-pular" onClick={() => (controles.current.pular = true)} aria-label="Pular">
          ⤒
        </button>
      </div>
    </div>
  )
}
