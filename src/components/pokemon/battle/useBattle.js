import { useCallback, useEffect, useRef, useState } from 'react'
import { cpuChoice, createBattle, makeFighter, resolveTurn } from '../../../lib/pokeBattle/battleEngine'
import { getBattleMoves } from '../../../services/pokeBattle'
import { getPokemon } from '../../../services/pokeapi'

const STEP_MS = 900

async function loadFighter(id) {
  const poke = await getPokemon(id)
  const moves = await getBattleMoves(id, poke.types)
  return makeFighter(poke, moves)
}

/**
 * Estado da batalha contra o computador. A conta do turno fica no motor (lib/pokeBattle);
 * aqui só guardamos o estado e mostramos as mensagens do turno uma de cada vez, com o PS descendo junto.
 * Para virar jogador contra jogador, troque o `cpuChoice` pela escolha que chegar do outro celular.
 */
export function useBattle(list) {
  const [phase, setPhase] = useState('pick') // pick | loading | fight
  const [battle, setBattle] = useState(null)
  const [playing, setPlaying] = useState(null) // { from, next, step }: turno sendo mostrado
  const [error, setError] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const start = useCallback(
    async (playerId) => {
      clearTimeout(timer.current)
      setPlaying(null)
      setError(null)
      setPhase('loading')
      try {
        let foeId = playerId
        while (foeId === playerId) foeId = list[Math.floor(Math.random() * list.length)].id
        const [a, b] = await Promise.all([loadFighter(playerId), loadFighter(foeId)])
        setBattle(createBattle(a, b))
        setPhase('fight')
      } catch (err) {
        setError(err)
        setPhase('pick')
      }
    },
    [list],
  )

  // mostra a próxima mensagem do turno; na última, o turno vira o estado oficial
  useEffect(() => {
    if (!playing) return
    timer.current = setTimeout(() => {
      if (playing.step + 1 < playing.next.turnLog.length) setPlaying({ ...playing, step: playing.step + 1 })
      else {
        setBattle(playing.next)
        setPlaying(null)
      }
    }, STEP_MS)
    return () => clearTimeout(timer.current)
  }, [playing])

  const choose = useCallback(
    (moveIndex) => {
      if (!battle || battle.winner || playing) return
      const next = resolveTurn(battle, { a: moveIndex, b: cpuChoice(battle, 'b') })
      setPlaying({ from: battle, next, step: 0 })
    },
    [battle, playing],
  )

  // o que aparece na tela durante o turno: PS de cada lado até a mensagem atual e quem acabou de apanhar
  let view = battle
  let message = null
  let hitSide = null
  if (playing) {
    const shown = playing.next.turnLog.slice(0, playing.step + 1)
    const hpOf = (side) => shown.filter((e) => e.hit === side).at(-1)?.hpAfter ?? playing.from[side].hp
    view = {
      ...playing.next,
      winner: null,
      a: { ...playing.next.a, hp: hpOf('a') },
      b: { ...playing.next.b, hp: hpOf('b') },
    }
    const current = shown.at(-1)
    message = current.text
    hitSide = current.hit ?? null
  }

  const back = useCallback(() => {
    clearTimeout(timer.current)
    setPlaying(null)
    setBattle(null)
    setPhase('pick')
  }, [])

  return { phase, battle: view, busy: !!playing, message, hitSide, step: playing?.step ?? -1, error, start, choose, back }
}
