import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Modelos 3D da Kenney (CC0), preparados por scripts/mapa3d-modelos.mjs.
export const URL_CENARIO = '/mapa3d/cenario.glb'
export const URL_BONECO = '/mapa3d/boneco.glb'

/** Carrega um .glb (com cache: o mesmo arquivo só baixa uma vez). Suspende até chegar. */
export function useGlb(url) {
  return useLoader(GLTFLoader, url)
}

/** Começa a baixar antes de precisar (chamado quando a página abre). */
export function preCarregar() {
  useLoader.preload(GLTFLoader, URL_CENARIO)
  useLoader.preload(GLTFLoader, URL_BONECO)
}

/**
 * Peças do cenário por nome ("tree_oak" → objeto 3D). Cada uso faz um clone,
 * que reaproveita a mesma geometria e material (fica leve mesmo com muitas árvores).
 */
export function useCenario() {
  const gltf = useGlb(URL_CENARIO)
  return useMemo(() => {
    const pecas = {}
    for (const filho of gltf.scene.children) {
      if (!filho.name.startsWith('M_')) continue
      filho.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      pecas[filho.name.slice(2)] = filho
    }
    return pecas
  }, [gltf])
}
