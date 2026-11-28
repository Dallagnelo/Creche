import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clone as cloneComOssos } from 'three/examples/jsm/utils/SkeletonUtils.js'
import ArmaNoOsso from './ArmaNoOsso'
import { useGlb } from './useModelos'

// Animações que tocam uma vez só e param no último quadro (morrer fica caído)
const UMA_VEZ = new Set(['ataque', 'apanhar', 'morrer', 'acordar'])

// Um boneco animado. `tipo` traz o arquivo, a escala, os nomes das animações e as armas.
// Não sabe andar sozinho: quem o controla escreve em `anim.current`:
//   vel (m/s), noAr, festa, e `acao` + `acaoId` para forçar uma animação (bater, apanhar, morrer...).
// Assim o mesmo boneco serve para o jogador, para os esqueletos e, no futuro, para os outros jogadores.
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
  const ultimoId = useRef(-1)

  useEffect(() => () => mixer.stopAllAction(), [mixer])

  useFrame((_, dt) => {
    const st = anim?.current ?? {}
    const vel = st.vel ?? 0
    const base = st.noAr ? 'pulo' : vel > 3.2 ? 'correr' : vel > 0.1 ? 'andar' : st.defendendo ? 'defender' : st.festa ? 'festa' : 'parado'
    const nome = st.acao && acoes[st.acao] ? st.acao : base
    const nova = acoes[nome] ?? acoes.parado
    const repetir = st.acao && st.acaoId !== ultimoId.current
    if (nova && (atual.current !== nova || repetir)) {
      if (st.acao) ultimoId.current = st.acaoId
      const umaVez = UMA_VEZ.has(nome)
      nova.setLoop(umaVez ? THREE.LoopOnce : THREE.LoopRepeat, Infinity)
      nova.clampWhenFinished = umaVez
      nova.reset().play()
      if (atual.current && atual.current !== nova) atual.current.crossFadeTo(nova, 0.12, false)
      atual.current = nova
    }
    // passo acompanha a velocidade (analógico pela metade = anda mais devagar)
    if (acoes.andar) acoes.andar.timeScale = Math.max(0.7, vel / 2)
    mixer.update(dt)
  })

  return (
    <primitive object={modelo} scale={tipo.escala}>
      {tipo.armas?.map((a) => (
        <Suspense key={a.url + a.osso} fallback={null}>
          <ArmaNoOsso modelo={modelo} url={a.url} osso={a.osso} />
        </Suspense>
      ))}
    </primitive>
  )
}
