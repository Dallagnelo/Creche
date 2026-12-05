import { TYPES } from '../../../services/pokeapi'

/** Os 4 golpes do jogador, com a cor do tipo, poder e PP restante. */
export default function BattleMoves({ moves, disabled, onChoose }) {
  const allEmpty = moves.every((m) => m.ppLeft <= 0) // sem PP em tudo: deixa usar mesmo assim, para não travar
  return (
    <div className="pkb-moves">
      {moves.map((m, i) => (
        <button
          key={m.key}
          type="button"
          className="pkb-move"
          style={{ '--type': TYPES[m.type]?.color ?? '#999' }}
          disabled={disabled || (m.ppLeft <= 0 && !allEmpty)}
          onClick={() => onChoose(i)}
        >
          <strong>{m.name}</strong>
          <small>
            {TYPES[m.type]?.name ?? m.type}
            <span className="pkb-cls"> · {m.damageClass === 'physical' ? 'Físico' : 'Especial'}</span> · Poder {m.power}
          </small>
          <small>
            PP {m.ppLeft}/{m.pp}
            {m.accuracy != null && m.accuracy < 100 ? ` · ${m.accuracy}%` : ''}
          </small>
        </button>
      ))}
    </div>
  )
}
