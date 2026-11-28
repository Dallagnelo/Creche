import { useState } from 'react'
import Mapa3d from '../components/mapa3d/Mapa3d'

// /mapa-3d: testes em 3D (só admin). Carregado sob demanda para o Three.js não pesar o resto do site.
// Duas áreas: a ilha (passeio) e a masmorra (luta com esqueletos).
const AREAS = [
  ['ilha', '🏝️ Ilha', 'Uma ilha pequena para andar com o boneco.'],
  ['masmorra', '💀 Masmorra', 'Derrote 6 esqueletos para abrir a porta e enfrente o Rei Esqueleto.'],
]

export default function Mapa3dPage() {
  const [area, setArea] = useState('ilha')
  const sub = AREAS.find((a) => a[0] === area)[2]
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mapa 3D</h1>
          <p className="page-sub">Teste só do adm. {sub}</p>
        </div>
        <div className="t2-rooms" role="tablist" aria-label="Área do mapa 3D">
          {AREAS.map(([k, nome]) => (
            <button key={k} type="button" role="tab" aria-selected={area === k} className={area === k ? 'is-on' : ''} onClick={() => setArea(k)}>
              {nome}
            </button>
          ))}
        </div>
      </div>
      {/* key: trocar de área começa uma partida nova */}
      <Mapa3d key={area} mapa={area} />
    </>
  )
}
