import { useState } from 'react'
import { spriteUrl } from '../../../services/pokeapi'
import { PokeTypes } from '../PokeBits'

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

/** Um lado da arena: nome, tipos, barra de PS e o sprite (o jogador aparece de costas, como nos jogos). */
export default function FighterCard({ fighter, mine, hit, fainted, step }) {
  const pct = Math.max(0, (fighter.hp / fighter.maxHp) * 100)
  const tone = pct > 50 ? 'is-ok' : pct > 20 ? 'is-mid' : 'is-low'
  return (
    <div className={`pkb-side ${mine ? 'is-mine' : 'is-foe'}`}>
      <div className="pkb-info">
        <div className="pkb-name">
          <strong>{fighter.name}</strong>
          <small>Nv. 50</small>
        </div>
        <PokeTypes types={fighter.types} />
        <div className="pkb-hp" role="meter" aria-label={`PS de ${fighter.name}`} aria-valuemin={0} aria-valuemax={fighter.maxHp} aria-valuenow={fighter.hp}>
          <span className="pkb-hp-label">PS</span>
          <span className="pkb-hp-track">
            <span className={`pkb-hp-fill ${tone}`} style={{ width: `${pct}%` }} />
          </span>
        </div>
        {mine && (
          <div className="pkb-hp-num">
            {fighter.hp}/{fighter.maxHp}
          </div>
        )}
      </div>
      {/* a chave muda a cada golpe recebido para a animação de dano tocar de novo */}
      <div key={hit ? `hit-${step}` : 'idle'} className={`pkb-sprite ${hit ? 'is-hit' : ''} ${fainted ? 'is-fainted' : ''}`}>
        <Sprite key={fighter.id} id={fighter.id} back={mine} alt={fighter.name} />
      </div>
    </div>
  )
}

/** Sprite de costas para o jogador; nem todo Pokémon novo tem, então cai para o de frente. */
function Sprite({ id, back, alt }) {
  const [useBack, setUseBack] = useState(back)
  return (
    <img
      className="pk-pixel"
      src={useBack ? `${SPRITES}/back/${id}.png` : spriteUrl(id)}
      alt={alt}
      width={96}
      height={96}
      onError={() => useBack && setUseBack(false)}
    />
  )
}
