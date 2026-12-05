import { ErrorBox, Spinner } from '../../Feedback'
import BattleMoves from './BattleMoves'
import BattlePicker from './BattlePicker'
import FighterCard from './FighterCard'
import { useBattle } from './useBattle'
import '../../../styles/pokemon-battle.css'

/** Batalha Pokémon por turnos contra o computador (protótipo): 1 contra 1, golpes e status da PokéAPI. */
export default function PokeBattle({ list }) {
  const { phase, battle, busy, message, hitSide, step, error, start, choose, back } = useBattle(list)

  if (phase === 'loading') return <Spinner label="Preparando a arena..." />
  if (phase === 'pick' || !battle) {
    return (
      <>
        {error && <ErrorBox error={error} />}
        <BattlePicker list={list} onPick={start} />
      </>
    )
  }

  const { a, b, winner } = battle
  const text = message ?? (winner ? (winner === 'a' ? `Você venceu! ${b.name} não aguentou.` : `Você perdeu... ${a.name} desmaiou.`) : `O que ${a.name} vai fazer?`)

  return (
    <div className="pkb">
      <div className="pkb-arena">
        <FighterCard fighter={b} hit={busy && hitSide === 'b'} fainted={b.hp <= 0} step={step} />
        <FighterCard fighter={a} mine hit={busy && hitSide === 'a'} fainted={a.hp <= 0} step={step} />
      </div>
      <p className="pkb-msg" aria-live="polite">
        {text}
      </p>
      {winner && !busy ? (
        <div className="pkb-end">
          <button type="button" className="btn btn-primary" onClick={() => start(a.id)}>
            Lutar de novo com {a.name}
          </button>
          <button type="button" className="btn" onClick={back}>
            Trocar de Pokémon
          </button>
        </div>
      ) : (
        <>
          <BattleMoves moves={a.moves} disabled={busy} onChoose={choose} />
          <button type="button" className="btn btn-ghost pkb-flee" onClick={back} disabled={busy}>
            Fugir
          </button>
        </>
      )}
    </div>
  )
}
