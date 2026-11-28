import { useCallback, useState } from 'react'
import { VIDA_JOGADOR } from '../../../lib/mapa3d/calabouco/combate'
import BotoesCalabouco from './BotoesCalabouco'
import CalaboucoCena from './CalaboucoCena'
import HudCalabouco from './HudCalabouco'
import useJogoCalabouco from './useJogoCalabouco'

// A masmorra dentro do palco do Mapa 3D: cena, placar, botões de luta e o aviso de carregando.
// `key` no pai recria tudo ao entrar de novo (partida nova).
export default function Calabouco({ controles, boneco }) {
  const api = useJogoCalabouco()
  const [pronto, setPronto] = useState(false)
  const aoCarregar = useCallback(() => setPronto(true), [])
  // clique no jogo (PC) também bate
  const clicar = (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) controles.current.atacar = true
  }
  return (
    <>
      <div className="m3d-cena" onPointerDown={clicar}>
        <CalaboucoCena api={api} boneco={boneco} controles={controles} aoCarregar={aoCarregar} />
      </div>
      {!pronto && <div className="m3d-carregando">Carregando a masmorra…</div>}
      <HudCalabouco hud={api.hud} vidaMax={VIDA_JOGADOR} />
      <BotoesCalabouco controles={controles} />
    </>
  )
}
