import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGlb } from '../useModelos'

// Desenha as flechas e as bolas de magia. As contas (andar, bater) ficam em lib/mapa3d/calabouco/projeteis.js.
// Um número fixo de "vagas" já montadas: cada quadro só move e mostra/esconde, sem criar nada novo
// (criar e apagar objetos 3D toda hora deixa o celular engasgando).

export const URL_FLECHA = '/mapa3d/esqueletos/armas/skeleton_arrow.glb'
const VAGAS = 16

const geoBola = new THREE.SphereGeometry(0.16, 12, 8)
const geoBrilho = new THREE.SphereGeometry(0.42, 12, 8)
// cor da magia: do jogador azul-claro, dos esqueletos roxa (para saber de quem desviar)
const COR = { jogador: '#3fb8ff', mob: '#b04dff' }
const MIOLO = { jogador: '#d6f2ff', mob: '#f0dcff' }

function Vaga({ indice, lista, flecha }) {
  const grupo = useRef()
  const bola = useRef()
  const haste = useRef()
  const mat = useMemo(
    () => ({
      nucleo: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      brilho: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    }),
    [],
  )
  useFrame(({ clock }) => {
    const p = lista[indice]
    const g = grupo.current
    if (!g) return
    g.visible = !!p
    if (!p) return
    g.position.set(p.x, p.y, p.z)
    g.rotation.y = p.rot
    const magia = p.tipo === 'magia'
    bola.current.visible = magia
    haste.current.visible = !magia && p.vivo // a flecha some ao bater
    if (magia) {
      mat.brilho.color.set(COR[p.dono])
      mat.nucleo.color.set(MIOLO[p.dono])
      // pulsando enquanto voa; ao bater, estoura (cresce e some)
      const s = p.vivo ? 1 + Math.sin(clock.elapsedTime * 25) * 0.15 : 1 + (0.25 - p.fim) * 8
      bola.current.scale.setScalar(s)
      mat.brilho.opacity = p.vivo ? 0.8 : Math.max(0, p.fim * 3)
    }
  })
  return (
    <group ref={grupo} visible={false}>
      <group ref={bola}>
        <mesh geometry={geoBola} material={mat.nucleo} />
        <mesh geometry={geoBrilho} material={mat.brilho} />
      </group>
      {/* a ponta da flecha do pack fica em -Y: deitada assim, aponta para a frente (+Z) */}
      <primitive ref={haste} object={flecha} rotation-x={-Math.PI / 2} scale={1.8} />
    </group>
  )
}

// Uma luz só, que segue a primeira magia no ar: ilumina as paredes sem pesar (luz nova recompila tudo).
function LuzDaMagia({ lista }) {
  const luz = useRef()
  useFrame(() => {
    const p = lista.find((q) => q.tipo === 'magia' && q.vivo)
    luz.current.intensity = p ? 14 : 0
    if (p) {
      luz.current.position.set(p.x, p.y + 0.3, p.z)
      luz.current.color.set(COR[p.dono])
    }
  })
  return <pointLight ref={luz} intensity={0} distance={7} decay={1.5} />
}

export default function Projeteis({ jogo }) {
  const gltf = useGlb(URL_FLECHA)
  const flechas = useMemo(() => Array.from({ length: VAGAS }, () => gltf.scene.clone(true)), [gltf])
  const lista = jogo.current.projeteis
  return (
    <>
      {flechas.map((f, i) => (
        <Vaga key={i} indice={i} lista={lista} flecha={f} />
      ))}
      <LuzDaMagia lista={lista} />
    </>
  )
}
