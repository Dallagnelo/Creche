// Botões de luta para toque: atacar (toque) e defender (segure). No PC: J/F bate, K/Shift defende.
export default function BotoesCalabouco({ controles }) {
  const segurar = (v) => (e) => {
    e.preventDefault()
    controles.current.defender = v
  }
  const girar = (k) => () => {
    controles.current.giro += k
  }
  return (
    <div className="m3d-botoes m3d-botoes-acao is-luta">
      <button type="button" onClick={girar(1)} aria-label="Girar câmera para a esquerda">⟲</button>
      <button type="button" onClick={girar(-1)} aria-label="Girar câmera para a direita">⟳</button>
      <button
        type="button"
        className="m3d-defender"
        onPointerDown={segurar(true)}
        onPointerUp={segurar(false)}
        onPointerLeave={segurar(false)}
        onPointerCancel={segurar(false)}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Defender (segure)"
      >
        🛡
      </button>
      <button type="button" className="m3d-pular m3d-atacar" onPointerDown={() => (controles.current.atacar = true)} aria-label="Atacar">
        ⚔
      </button>
    </div>
  )
}
