import { useEffect } from 'react'
import { useGlb } from './useModelos'

// Põe uma arma solta (ex.: machado do esqueleto) na mão do boneco, presa ao osso "handslot".
// O Three.js tira os pontos dos nomes ("handslot.r" vira "handslotr"), por isso procura dos dois jeitos.
export default function ArmaNoOsso({ modelo, url, osso }) {
  const gltf = useGlb(url)
  useEffect(() => {
    const alvo = modelo.getObjectByName(osso) ?? modelo.getObjectByName(osso.replace(/\./g, ''))
    if (!alvo) return undefined
    const arma = gltf.scene.clone()
    arma.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    alvo.add(arma)
    return () => alvo.remove(arma)
  }, [modelo, gltf, osso])
  return null
}
