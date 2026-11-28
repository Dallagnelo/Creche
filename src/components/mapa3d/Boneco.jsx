import { forwardRef, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clone as cloneComOssos } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { URL_BONECO, useGlb } from './useModelos'

// Boneco da Kenney (CC0) com as animações parado (idle), andando (walk) e pulando (jump).
// Não sabe andar sozinho: quem o controla diz em `anim` a velocidade e se está no ar.
// Assim o mesmo boneco serve para o jogador e, no futuro, para os outros (até 10 no multijogador).
const ESCALA = 1.5

const Boneco = forwardRef(function Boneco({ anim }, ref) {
  const gltf = useGlb(URL_BONECO)
  // SkeletonUtils: cada boneco precisa do próprio esqueleto para animar separado
  const modelo = useMemo(() => {
    const c = cloneComOssos(gltf.scene)
    c.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    return c
  }, [gltf])
  const mixer = useMemo(() => new THREE.AnimationMixer(modelo), [modelo])
  const acoes = useMemo(() => {
    const a = {}
    for (const clip of gltf.animations) a[clip.name] = mixer.clipAction(clip)
    return a
  }, [gltf, mixer])
  const atual = useRef(null)

  useEffect(() => () => mixer.stopAllAction(), [mixer])

  useFrame((_, dt) => {
    const st = anim?.current ?? {}
    const nome = st.noAr ? 'jump' : (st.vel ?? 0) > 0.1 ? 'walk' : 'idle'
    if (atual.current !== nome && acoes[nome]) {
      const nova = acoes[nome]
      nova.reset().play()
      if (atual.current && acoes[atual.current]) acoes[atual.current].crossFadeTo(nova, 0.15, false)
      atual.current = nome
    }
    // anda mais rápido no analógico todo, mais devagar com ele pela metade
    if (acoes.walk) acoes.walk.timeScale = Math.max(0.6, (st.vel ?? 0) / 4)
    mixer.update(dt)
  })

  return (
    <group ref={ref}>
      <primitive object={modelo} scale={ESCALA} />
    </group>
  )
})

export default Boneco
