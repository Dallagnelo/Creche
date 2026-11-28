import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clone as cloneComOssos } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useGlb } from './useModelos'

// Um boneco animado (parado, andando, correndo, pulando e comemorando).
// `tipo` vem de lib/mapa3d/bonecos.js. Não sabe andar sozinho: quem o controla diz em `anim`
// a velocidade, se está no ar e se está comemorando. Assim o mesmo boneco serve para o jogador
// e, no futuro, para os outros (até 10 no multijogador).
export default function Boneco({ tipo, anim }) {
  const gltf = useGlb(tipo.url)
  // SkeletonUtils: cada boneco precisa do próprio esqueleto para animar separado
  const modelo = useMemo(() => {
    const c = cloneComOssos(gltf.scene)
    c.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.frustumCulled = false // osso mexendo pode tirar a malha da "caixa" e ela sumir na borda da tela
      }
    })
    return c
  }, [gltf])
  const mixer = useMemo(() => new THREE.AnimationMixer(modelo), [modelo])
  const acoes = useMemo(() => {
    const porNome = {}
    for (const clip of gltf.animations) porNome[clip.name] = mixer.clipAction(clip)
    const a = {}
    for (const [k, nome] of Object.entries(tipo.anims)) if (porNome[nome]) a[k] = porNome[nome]
    return a
  }, [gltf, mixer, tipo])
  const atual = useRef(null)

  useEffect(() => () => mixer.stopAllAction(), [mixer])

  useFrame((_, dt) => {
    const st = anim?.current ?? {}
    const vel = st.vel ?? 0
    const nome = st.noAr ? 'pulo' : vel > 3.2 ? 'correr' : vel > 0.1 ? 'andar' : st.festa ? 'festa' : 'parado'
    const nova = acoes[nome]
    if (nova && atual.current !== nova) {
      nova.reset().play()
      if (atual.current) atual.current.crossFadeTo(nova, 0.18, false)
      atual.current = nova
    }
    // passo acompanha a velocidade (analógico pela metade = anda mais devagar)
    if (acoes.andar) acoes.andar.timeScale = Math.max(0.7, vel / 2)
    mixer.update(dt)
  })

  return <primitive object={modelo} scale={tipo.escala} />
}
