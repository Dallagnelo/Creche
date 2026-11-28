import { BONECOS } from '../../lib/mapa3d/bonecos'

// Painel para trocar de boneco, por cima do mapa. Troca na hora, sem sair do lugar.
export default function EscolhaBoneco({ atual, escolher, fechar }) {
  return (
    <div className="m3d-escolha" role="dialog" aria-label="Escolher boneco">
      <div className="m3d-escolha-topo">
        <strong>Escolha o boneco</strong>
        <button type="button" onClick={fechar} aria-label="Fechar">
          ✕
        </button>
      </div>
      <div className="m3d-escolha-lista">
        {BONECOS.map((b) => (
          <button
            key={b.id}
            type="button"
            className={b.id === atual ? 'is-on' : ''}
            aria-pressed={b.id === atual}
            onClick={() => {
              escolher(b.id)
              fechar()
            }}
          >
            {b.nome}
          </button>
        ))}
      </div>
    </div>
  )
}
