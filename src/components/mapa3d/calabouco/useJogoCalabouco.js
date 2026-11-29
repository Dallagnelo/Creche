import { useCallback, useMemo, useRef, useState } from 'react'
import { ARMAS_PADRAO, DEFESA, RENASCE_JOGADOR, VIDA_JOGADOR, alvosDoGolpe, danoRecebido } from '../../../lib/mapa3d/calabouco/combate'
import { TIPOS_MOB, corpoDoMob, criarMobs, ferirMob } from '../../../lib/mapa3d/calabouco/mobs'
import { MUNDO, criarMover } from '../../../lib/mapa3d/calabouco/mundo'
import { criarProjetil } from '../../../lib/mapa3d/calabouco/projeteis'
import { ABATES_PORTA } from '../../../lib/mapa3d/calabouco/planta'

// Estado da partida na masmorra, num ref (o jogo lê e escreve 60x por segundo sem redesenhar o React).
// O placar da tela (`hud`) só muda quando algo muda de verdade.
// Pensando no multijogador: `jogo` é um objeto simples, fácil de mandar pela rede; cada jogador
// viraria um item de uma lista `jogadores` e os esqueletos seriam calculados por um só (o "host").
export default function useJogoCalabouco() {
  const jogo = useRef(null)
  if (!jogo.current) {
    jogo.current = {
      mobs: criarMobs(MUNDO.spawns),
      jogador: { x: MUNDO.inicio.x, z: MUNDO.inicio.z, rot: Math.PI, vida: VIDA_JOGADOR, vidaMax: VIDA_JOGADOR, morto: false, t: 0, recarga: 0, atacando: false, defendendo: false, apanhando: 0, anim: null },
      projeteis: [], abates: 0, portaAberta: false, bausAbertos: {}, chefeVencido: false, terminou: false, tempo: 0, tremor: 0, espinhoCd: 0,
    }
  }
  const mover = useMemo(() => criarMover(jogo.current), [])
  const [hud, setHud] = useState({ vida: VIDA_JOGADOR, abates: 0, fase: 'abates', chefe: null, msg: null })
  const msgTimer = useRef(null)

  const avisar = useCallback((msg, segundos = 3) => {
    setHud((h) => ({ ...h, msg }))
    clearTimeout(msgTimer.current)
    msgTimer.current = setTimeout(() => setHud((h) => ({ ...h, msg: null })), segundos * 1000)
  }, [])

  /** Copia para a tela o que mudou (chamado a cada quadro; só redesenha quando muda). */
  const sincronizar = useCallback(() => {
    const g = jogo.current
    const chefe = g.mobs.find((m) => m.tipo === 'chefe')
    const chefeHud = chefe && chefe.estado !== 'dormindo' && chefe.estado !== 'morto' ? Math.ceil(chefe.vida) : null
    setHud((h) => {
      const vida = Math.ceil(g.jogador.vida)
      const fase = g.terminou ? 'fim' : g.chefeVencido ? 'bau' : g.portaAberta ? 'chefe' : 'abates'
      if (h.vida === vida && h.abates === g.abates && h.fase === fase && h.chefe === chefeHud) return h
      return { ...h, vida, abates: g.abates, fase, chefe: chefeHud, chefeMax: chefe ? TIPOS_MOB.chefe.vida : 0 }
    })
  }, [])

  /** O jogador leva dano (de um esqueleto ou dos espinhos, quando `de` é null). */
  const receberDano = useCallback(
    (dano, de) => {
      const j = jogo.current.jogador
      if (j.morto) return
      const real = de ? danoRecebido(j, de, dano) : dano
      j.vida = Math.max(0, j.vida - real)
      jogo.current.tremor = Math.min(0.5, 0.1 + real / 60)
      const anim = j.anim
      if (j.vida <= 0) {
        j.morto = true
        j.t = RENASCE_JOGADOR
        j.atacando = false
        if (anim) {
          anim.acao = 'morrer'
          anim.acaoId++
        }
        avisar('Você caiu! Voltando ao começo...', RENASCE_JOGADOR)
      } else if (real >= dano * DEFESA * 1.5 && anim) {
        // golpe que passou da defesa: o boneco sente
        j.apanhando = 0.35
        j.atacando = false
        anim.acao = 'apanhar'
        anim.acaoId++
      }
    },
    [avisar],
  )

  /** Um esqueleto leva dano do jogador (golpe ou projétil): conta abates, abre a porta, vence o chefe. */
  const ferir = useCallback(
    (m, dano) => {
      const g = jogo.current
      if (!ferirMob(m, dano)) return
      if (m.tipo === 'chefe') {
        g.chefeVencido = true
        avisar('Você derrotou o Rei Esqueleto! Abra o baú de ouro.', 5)
        return
      }
      g.abates++
      if (!g.portaAberta && g.abates >= ABATES_PORTA) {
        g.portaAberta = true
        avisar('A porta do norte se abriu! O Rei Esqueleto espera...', 5)
      }
    },
    [avisar],
  )

  /** Golpe do jogador: de perto fere os esqueletos na frente; de longe solta uma flecha ou magia. */
  const golpear = useCallback(
    (arma = ARMAS_PADRAO) => {
      const g = jogo.current
      const j = g.jogador
      if (arma.projetil) {
        g.projeteis.push(criarProjetil({ tipo: arma.projetil, dono: 'jogador', x: j.x, z: j.z, rot: j.rot, dano: arma.dano }))
        return
      }
      for (const m of alvosDoGolpe(j, g.mobs, arma, corpoDoMob)) ferir(m, arma.dano)
    },
    [ferir],
  )

  return { jogo, hud, avisar, mover, sincronizar, receberDano, golpear, ferir }
}
