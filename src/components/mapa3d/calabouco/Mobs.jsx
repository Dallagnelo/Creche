import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TIPOS_MOB } from '../../../lib/mapa3d/calabouco/mobs'
import Boneco from '../Boneco'

// Desenha os esqueletos. A IA está em lib/mapa3d/calabouco/mobs.js; aqui só copia posição e animação.

const fundo = new THREE.MeshBasicMaterial({ color: '#1b0b0b', depthTest: false })
const plano = new THREE.PlaneGeometry(1, 0.12)

function BarraVida({ mob, altura }) {
  const grupo = useRef()
  const cheio = useRef()
  const cor = useMemo(() => new THREE.MeshBasicMaterial({ color: mob.tipo === 'chefe' ? '#ffb020' : '#e0404a', depthTest: false }), [mob.tipo])
  useFrame(({ camera }) => {
    const g = grupo.current
    if (!g) return
    g.visible = mob.estado !== 'morto' && mob.vida < mob.vidaMax
    if (!g.visible) return
    g.quaternion.copy(camera.quaternion) // sempre de frente para a câmera
    const p = Math.max(0, mob.vida / mob.vidaMax)
    cheio.current.scale.x = p
    cheio.current.position.x = -(1 - p) / 2
  })
  return (
    <group ref={grupo} position-y={altura} renderOrder={10}>
      <mesh geometry={plano} material={fundo} scale={[1.04, 1.4, 1]} renderOrder={10} />
      <mesh ref={cheio} geometry={plano} material={cor} position-z={0.01} renderOrder={11} />
    </group>
  )
}

function Mob({ mob }) {
  const corpo = useRef()
  const tipo = TIPOS_MOB[mob.tipo]
  const anim = useMemo(() => ({ current: mob.anim }), [mob])
  useFrame(() => {
    const c = corpo.current
    if (!c) return
    c.position.set(mob.x, 0, mob.z)
    c.rotation.y = mob.rot
  })
  return (
    <group ref={corpo}>
      <Suspense fallback={null}>
        <Boneco tipo={tipo} anim={anim} />
      </Suspense>
      <BarraVida mob={mob} altura={2.3 * tipo.escala} />
      {/* sombra redonda falsa: barata e ajuda a ver onde o esqueleto pisa */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.06} scale={tipo.escala}>
        <circleGeometry args={[0.55, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  )
}

export default function Mobs({ jogo }) {
  return jogo.current.mobs.map((m) => <Mob key={m.id} mob={m} />)
}
