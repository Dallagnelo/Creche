import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { LADO, LUZES } from '../../../lib/mapa3d/calabouco/planta'
import { TIPOS_MOB } from '../../../lib/mapa3d/calabouco/mobs'
import { MUNDO } from '../../../lib/mapa3d/calabouco/mundo'
import Jogador from '../Jogador'
import ControleJogo from './ControleJogo'
import Estrutura from './Estrutura'
import Interativos from './Interativos'
import Mobs from './Mobs'
import Projeteis, { URL_FLECHA } from './Projeteis'
import useCombateJogador from './useCombateJogador'
import usePecasCalabouco from './usePecasCalabouco'
import { useGlb } from '../useModelos'

// tudo que precisa estar baixado antes de mostrar a masmorra (esqueletos e as armas deles)
const ARQUIVOS_MOBS = [...new Set([...Object.values(TIPOS_MOB).flatMap((t) => [t.url, ...t.armas.map((a) => a.url)]), URL_FLECHA])]
function usePreCarregarMobs() {
  for (const url of ARQUIVOS_MOBS) useGlb(url) // eslint-disable-line react-hooks/rules-of-hooks -- lista fixa
}

// câmera mais alta e mais perto que na ilha: as paredes têm 4 m e não podem tapar o boneco
const CAMERA = { deitada: { dist: 7, altura: 10 }, emPe: { dist: 7.5, altura: 12.5 } }

// Luz das salas piscando de leve, como tocha
function Luzes() {
  const luzes = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    luzes.current.forEach((l, i) => {
      if (l) l.intensity = 48 + Math.sin(t * 7 + i * 2) * 5 + Math.sin(t * 13 + i) * 3
    })
  })
  return LUZES.map((l, i) => (
    <pointLight key={i} ref={(el) => (luzes.current[i] = el)} position={[l.col * LADO, 3.4, l.lin * LADO]} color="#ffb366" distance={26} decay={1.4} />
  ))
}

// Lanterna que acompanha o jogador: o caminho sempre fica visível
function Lanterna({ estado }) {
  const luz = useRef()
  useFrame(() => {
    const e = estado.current
    if (e && luz.current) luz.current.position.set(e.x, 3, e.z)
  })
  return <pointLight ref={luz} color="#ffd9a0" intensity={16} distance={12} decay={1.3} />
}

function Mundo({ api, boneco, controles, estado, aoCarregar }) {
  const pecas = usePecasCalabouco()
  usePreCarregarMobs()
  const combate = useCombateJogador(api)
  const mundo = useRef({ mover: api.mover, inicio: MUNDO.inicio, camera: CAMERA }).current
  useEffect(() => aoCarregar(), [aoCarregar])
  // só no build de teste automático (vite --mode teste): deixa o teste ler e mexer na partida
  useEffect(() => {
    if (import.meta.env.MODE === 'teste') window.__masmorra = { jogo: api.jogo.current, estado }
  }, [api, estado])
  return (
    <>
      <Estrutura pecas={pecas} estado={estado} />
      <Interativos pecas={pecas} jogo={api.jogo} />
      <Mobs jogo={api.jogo} />
      <Projeteis jogo={api.jogo} />
      <Jogador controles={controles} estado={estado} boneco={boneco} mundo={mundo} combate={combate} />
      <ControleJogo api={api} />
    </>
  )
}

// Cena da masmorra: escura, com luz das tochas. Enquanto as peças baixam, a tela mostra "Carregando".
export default function CalaboucoCena({ api, boneco, controles, aoCarregar }) {
  const estado = useRef(null)
  return (
    <Canvas dpr={[1, 1.75]} camera={{ fov: 50, near: 0.1, far: 120, position: [MUNDO.inicio.x, 10, MUNDO.inicio.z + 7] }} onCreated={({ gl }) => gl.setClearColor('#07060a')}>
      <fog attach="fog" args={['#07060a', 16, 42]} />
      <hemisphereLight args={['#8a8fb5', '#2a1d14', 0.55]} />
      <Luzes />
      <Lanterna estado={estado} />
      <Suspense fallback={null}>
        <Mundo api={api} boneco={boneco} controles={controles} estado={estado} aoCarregar={aoCarregar} />
      </Suspense>
    </Canvas>
  )
}
