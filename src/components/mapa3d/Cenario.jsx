import { useMemo } from 'react'
import { ARVORES, CASAS, ESCALA_CASA, ESCALA_NATUREZA, EXTRAS, PEDRAS, PLANTAS } from '../../lib/mapa3d/mapa'
import { useCenario } from './useModelos'

// Tudo que fica em pé no mapa, com os modelos low poly da Kenney (CC0).
// Cada peça é um clone do modelo original; o chão da ilha fica a 0.1 de altura.

function Peca({ pecas, modelo, x, z, y = 0, giro = 0, escala = 1, sombra = true }) {
  const obj = useMemo(() => {
    const c = pecas[modelo]?.clone()
    if (c && !sombra) c.traverse((o) => (o.castShadow = false))
    return c
  }, [pecas, modelo, sombra])
  if (!obj) return null
  return <primitive object={obj} position={[x, 0.1 + y, z]} rotation-y={giro} scale={escala} />
}

export default function Cenario() {
  const pecas = useCenario()
  return (
    <group>
      {ARVORES.map((a, i) => (
        <Peca key={`a${i}`} pecas={pecas} {...a} escala={a.escala * ESCALA_NATUREZA} />
      ))}
      {PEDRAS.map((p, i) => (
        <Peca key={`p${i}`} pecas={pecas} {...p} escala={p.escala * ESCALA_NATUREZA} />
      ))}
      {/* plantinhas não fazem sombra: quase não aparece e economiza no celular */}
      {PLANTAS.map((f, i) => (
        <Peca key={`f${i}`} pecas={pecas} {...f} escala={f.escala * ESCALA_NATUREZA} sombra={false} />
      ))}
      {EXTRAS.map((e, i) => (
        <Peca key={`e${i}`} pecas={pecas} {...e} escala={e.escala ?? ESCALA_NATUREZA} />
      ))}
      {CASAS.map((c, i) => (
        <Peca key={`c${i}`} pecas={pecas} {...c} escala={ESCALA_CASA} />
      ))}
    </group>
  )
}
