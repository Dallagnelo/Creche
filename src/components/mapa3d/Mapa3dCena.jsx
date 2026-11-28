import { Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { INICIO, mover } from '../../lib/mapa3d/mapa'
import Cenario from './Cenario'
import Jogador from './Jogador'
import Terreno from './Terreno'

// tela em pé (celular) vê menos dos lados: a câmera sobe e se afasta para as árvores taparem menos
const MUNDO_ILHA = { mover, inicio: INICIO, camera: { deitada: { dist: 9, altura: 7.5 }, emPe: { dist: 11, altura: 11 } } }

// Cena 3D: céu, luzes, chão, cenário e o jogador. O <Canvas> do React Three Fiber cuida do loop.
export default function Mapa3dCena({ controles, boneco }) {
  const estado = useRef(null)
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 50, near: 0.1, far: 200, position: [INICIO.x, 6.5, INICIO.z + 9] }}
      onCreated={({ gl }) => gl.setClearColor('#9fd8f5')}
    >
      <fog attach="fog" args={['#9fd8f5', 30, 75]} />
      <hemisphereLight args={['#dff3ff', '#5b8a3a', 0.9]} />
      <directionalLight
        position={[14, 22, 10]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0005}
      />
      <Terreno />
      {/* enquanto os modelos baixam, aparece só a ilha; depois entram o cenário e o boneco */}
      <Suspense fallback={null}>
        <Cenario />
        <Jogador controles={controles} estado={estado} boneco={boneco} mundo={MUNDO_ILHA} />
      </Suspense>
    </Canvas>
  )
}
