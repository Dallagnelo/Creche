import { useMemo } from 'react'
import { ARMAS_PADRAO, VIDA_JOGADOR } from '../../../lib/mapa3d/calabouco/combate'
import { MUNDO } from '../../../lib/mapa3d/calabouco/mundo'

function maisPerto(mobs, j, max) {
  let melhor = null
  let dMin = max
  for (const m of mobs) {
    if (m.estado === 'morto') continue
    const d = Math.hypot(m.x - j.x, m.z - j.z)
    if (d < dMin) {
      dMin = d
      melhor = m
    }
  }
  return melhor
}

// Liga o Jogador ao combate: bater (J/botão), defender (K/segurar botão), cair e voltar ao começo.
// Devolve o objeto `combate` que o <Jogador> chama a cada quadro; passo() diz se o boneco está travado.
export default function useCombateJogador({ jogo, golpear }) {
  return useMemo(
    () => ({
      passo(dt, e, c, anim, boneco) {
        const j = jogo.current.jogador
        const arma = boneco.combate ?? ARMAS_PADRAO
        j.anim = anim
        j.x = e.x
        j.z = e.z
        j.rot = e.rot

        if (j.morto) {
          c.atacar = false
          j.t -= dt
          if (j.t <= 0) {
            // volta ao começo com a vida cheia
            e.x = MUNDO.inicio.x
            e.z = MUNDO.inicio.z
            e.rot = MUNDO.inicio.rot
            Object.assign(j, { morto: false, vida: VIDA_JOGADOR, atacando: false, apanhando: 0 })
            anim.acao = null
          }
          return true
        }

        j.recarga -= dt
        if (j.apanhando > 0) {
          j.apanhando -= dt
          if (j.apanhando <= 0 && anim.acao === 'apanhar') anim.acao = null
        }

        if (j.atacando) {
          j.t -= dt
          if (!j.golpeou && j.t <= arma.duracao - arma.golpeEm) {
            j.golpeou = true
            golpear(arma)
          }
          if (j.t <= 0) {
            j.atacando = false
            if (anim.acao === 'ataque') anim.acao = null
          }
        } else if (c.atacar && j.recarga <= 0 && j.apanhando <= 0) {
          // mira sozinho no esqueleto mais perto (no celular é difícil acertar a direção na mão)
          const alvo = maisPerto(jogo.current.mobs, j, arma.alcance + 2)
          if (alvo) e.rot = j.rot = Math.atan2(alvo.x - e.x, alvo.z - e.z)
          j.atacando = true
          j.golpeou = false
          j.t = arma.duracao
          j.recarga = arma.recarga
          anim.acao = 'ataque'
          anim.acaoId = (anim.acaoId ?? 0) + 1
        }
        c.atacar = false

        j.defendendo = !!c.defender && !j.atacando
        anim.defendendo = j.defendendo
        return j.atacando || j.defendendo || j.apanhando > 0
      },
    }),
    [jogo, golpear],
  )
}
