import { useMemo } from 'react'
import * as THREE from 'three'
import { LAGO, RAIO_AREIA, RAIO_ILHA, TRILHA } from '../../lib/mapa3d/mapa'

// Chão do mapa: mar em volta, faixa de areia, ilha de grama, lago e a trilha de terra.
export default function Terreno() {
  // a trilha é feita de "tábuas" achatadas ligando os pontos de TRILHA
  const trechos = useMemo(
    () =>
      TRILHA.slice(0, -1).map(([ax, az], i) => {
        const [bx, bz] = TRILHA[i + 1]
        return { x: (ax + bx) / 2, z: (az + bz) / 2, len: Math.hypot(bx - ax, bz - az) + 1.6, ang: Math.atan2(bx - ax, bz - az) }
      }),
    [],
  )
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.35} receiveShadow>
        <circleGeometry args={[120, 48]} />
        <meshStandardMaterial color="#3aa6c9" roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position-y={-0.2} receiveShadow>
        <cylinderGeometry args={[RAIO_AREIA, RAIO_AREIA + 1.5, 0.4, 48]} />
        <meshStandardMaterial color="#ecd9a0" roughness={1} />
      </mesh>
      <mesh position-y={-0.1} receiveShadow>
        <cylinderGeometry args={[RAIO_ILHA, RAIO_ILHA + 0.6, 0.4, 48]} />
        <meshStandardMaterial color="#7cc35a" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[LAGO.x, 0.11, LAGO.z]} receiveShadow>
        <circleGeometry args={[LAGO.r + 0.5, 32]} />
        <meshStandardMaterial color="#d9c48a" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[LAGO.x, 0.13, LAGO.z]}>
        <circleGeometry args={[LAGO.r, 32]} />
        <meshStandardMaterial color="#4cb8d8" roughness={0.15} metalness={0.2} />
      </mesh>
      {trechos.map((t, i) => (
        <mesh key={i} position={[t.x, 0.115, t.z]} rotation={[-Math.PI / 2, 0, t.ang]} receiveShadow>
          <planeGeometry args={[1.6, t.len]} />
          <meshStandardMaterial color="#b98a55" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
