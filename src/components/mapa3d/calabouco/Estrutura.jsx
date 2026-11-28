import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BANDEIRAS, ENFEITES, MUNDO } from '../../../lib/mapa3d/calabouco/mundo'
import { clonar } from './usePecasCalabouco'

// Chão, paredes, pilares, tochas, bandeiras e enfeites da masmorra.
// Paredes entre a câmera e o jogador ficam quase transparentes, para nunca esconder o boneco.

function Peca({ pecas, modelo, x, z, y = 0, giro = 0 }) {
  const obj = useMemo(() => clonar(pecas, modelo), [pecas, modelo])
  if (!obj) return null
  return <primitive object={obj} position={[x, y, z]} rotation-y={giro} />
}

function Paredes({ pecas, estado }) {
  // cada parede ganha material próprio (para mudar a transparência só dela)
  const paredes = useMemo(
    () =>
      MUNDO.paredes.map((p) => {
        const obj = clonar(pecas, p.modelo) ?? clonar(pecas, 'wall')
        const mats = []
        obj.traverse((o) => {
          if (o.isMesh) {
            o.material = o.material.clone()
            o.material.transparent = true
            mats.push(o.material)
          }
        })
        obj.position.set(p.x, 0, p.z)
        obj.rotation.y = p.giro
        return { ...p, obj, mats, opacidade: 1 }
      }),
    [pecas],
  )
  useFrame((_, dt) => {
    const e = estado.current
    if (!e) return
    // direção do jogador para a câmera (no chão)
    const cx = Math.sin(e.yaw)
    const cz = Math.cos(e.yaw)
    for (const p of paredes) {
      const vx = p.x - e.x
      const vz = p.z - e.z
      const d = Math.hypot(vx, vz)
      const naFrente = d < 7 && (vx * cx + vz * cz) / (d || 1) > 0.35
      const alvo = naFrente ? 0.18 : 1
      if (Math.abs(p.opacidade - alvo) < 0.01) continue
      p.opacidade += (alvo - p.opacidade) * Math.min(1, dt * 10)
      for (const m of p.mats) {
        m.opacity = p.opacidade
        m.depthWrite = p.opacidade > 0.95
      }
    }
  })
  return paredes.map((p, i) => <primitive key={i} object={p.obj} />)
}

export default function Estrutura({ pecas, estado }) {
  return (
    <group>
      {MUNDO.chao.map((c, i) => c.modelo && <Peca key={`c${i}`} pecas={pecas} {...c} />)}
      <Paredes pecas={pecas} estado={estado} />
      {MUNDO.pilares.map((p, i) => (
        <Peca key={`p${i}`} pecas={pecas} modelo="pillar_decorated" {...p} />
      ))}
      {MUNDO.tochas.map((t, i) => (
        <Peca key={`t${i}`} pecas={pecas} modelo="torch_mounted" x={t.x} z={t.z} y={2.6} giro={t.giro} />
      ))}
      {BANDEIRAS.map((b, i) => (
        <Peca key={`b${i}`} pecas={pecas} modelo={b.modelo} x={b.x} z={b.z} giro={b.giro} />
      ))}
      {ENFEITES.map((e, i) => (
        <Peca key={`e${i}`} pecas={pecas} {...e} />
      ))}
    </group>
  )
}
