import { useEffect, useState } from 'react'
import { acharBoneco, BONECO_PADRAO } from '../../lib/mapa3d/bonecos'
import { preCarregar } from './useModelos'

// Qual boneco a pessoa escolheu. Por enquanto fica só neste navegador (localStorage);
// no multijogador isso vai para o perfil, para os outros verem o mesmo boneco.
const CHAVE = 'm3d-boneco'

function ler() {
  try {
    return localStorage.getItem(CHAVE) || BONECO_PADRAO
  } catch {
    return BONECO_PADRAO
  }
}

export default function useBonecoEscolhido() {
  const [id, setId] = useState(ler)
  const boneco = acharBoneco(id)

  useEffect(() => {
    preCarregar(boneco.url)
    try {
      localStorage.setItem(CHAVE, boneco.id)
    } catch {
      // navegador sem armazenamento (aba anônima): só não lembra da escolha
    }
  }, [boneco])

  return [boneco, setId]
}
