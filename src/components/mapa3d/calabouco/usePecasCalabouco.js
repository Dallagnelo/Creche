import { useMemo } from 'react'
import { urlMasmorra } from '../../../lib/mapa3d/masmorra'
import { usePecas } from '../useModelos'

// Junta os 5 arquivos da masmorra (KayKit Dungeon) num dicionário só: nome da peça → objeto 3D.
export default function usePecasCalabouco() {
  const estrutura = usePecas(urlMasmorra('estrutura'))
  const moveis = usePecas(urlMasmorra('moveis'))
  const objetos = usePecas(urlMasmorra('objetos'))
  const bandeiras = usePecas(urlMasmorra('bandeiras'))
  const interativos = usePecas(urlMasmorra('interativos'))
  return useMemo(() => {
    const todas = { ...estrutura, ...moveis, ...objetos, ...bandeiras, ...interativos }
    // na masmorra a luz é das tochas: sombra de cada peça só pesaria no celular
    for (const p of Object.values(todas)) p.traverse((o) => (o.castShadow = false))
    return todas
  }, [estrutura, moveis, objetos, bandeiras, interativos])
}

/** Clona uma peça (reaproveita geometria e material). */
export const clonar = (pecas, nome) => pecas[nome]?.clone() ?? null
