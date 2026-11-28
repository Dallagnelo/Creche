import { forwardRef, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

// O boneco em formas simples. Não sabe andar sozinho: quem o controla diz a velocidade em `anim`.
// Assim o mesmo boneco serve para o jogador e, no futuro, para os outros (até 10 no multijogador).
const Boneco = forwardRef(function Boneco({ cor = '#ff8a3d', calca = '#35507a', pele = '#f2c29b', anim }, ref) {
  const pernaE = useRef()
  const pernaD = useRef()
  const bracoE = useRef()
  const bracoD = useRef()
  const fase = useRef(0)

  useFrame((_, dt) => {
    const v = anim?.current?.vel ?? 0
    fase.current += dt * v * 3.2
    const ang = Math.sin(fase.current) * Math.min(1, v / 3) * 0.7
    if (pernaE.current) pernaE.current.rotation.x = ang
    if (pernaD.current) pernaD.current.rotation.x = -ang
    if (bracoE.current) bracoE.current.rotation.x = -ang
    if (bracoD.current) bracoD.current.rotation.x = ang
  })

  return (
    <group ref={ref}>
      {[
        [pernaE, -0.13],
        [pernaD, 0.13],
      ].map(([r, x]) => (
        <group key={x} ref={r} position={[x, 0.5, 0]}>
          <mesh position-y={-0.25} castShadow>
            <boxGeometry args={[0.18, 0.5, 0.2]} />
            <meshStandardMaterial color={calca} />
          </mesh>
        </group>
      ))}
      <mesh position-y={0.8} castShadow>
        <boxGeometry args={[0.5, 0.6, 0.32]} />
        <meshStandardMaterial color={cor} />
      </mesh>
      {[
        [bracoE, -0.33],
        [bracoD, 0.33],
      ].map(([r, x]) => (
        <group key={x} ref={r} position={[x, 1.05, 0]}>
          <mesh position-y={-0.24} castShadow>
            <boxGeometry args={[0.14, 0.48, 0.16]} />
            <meshStandardMaterial color={cor} />
          </mesh>
        </group>
      ))}
      <mesh position-y={1.38} castShadow>
        <boxGeometry args={[0.46, 0.46, 0.44]} />
        <meshStandardMaterial color={pele} />
      </mesh>
      {/* olhos na frente (+z): é para lá que o boneco olha */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.42, 0.225]}>
          <boxGeometry args={[0.07, 0.09, 0.02]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      <mesh position-y={1.64} castShadow>
        <boxGeometry args={[0.5, 0.1, 0.48]} />
        <meshStandardMaterial color="#5a3a22" />
      </mesh>
    </group>
  )
})

export default Boneco
