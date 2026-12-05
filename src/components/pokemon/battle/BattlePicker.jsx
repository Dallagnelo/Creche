import { useMemo, useState } from 'react'
import ListSearch from '../../ListSearch'
import { plain } from '../../../services/pokeapi'
import { PokeSprite } from '../PokeBits'

// Sugestões quando a busca está vazia: os iniciais e alguns famosos.
const FAVORITES = [1, 4, 7, 25, 133, 94, 143, 149, 282, 448, 445, 658]

/** Escolha do Pokémon do jogador: busca por nome ou número, sugestões e "Sortear". */
export default function BattlePicker({ list, onPick }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const q = plain(query)
    if (!q) return FAVORITES.map((id) => list.find((p) => p.id === id)).filter(Boolean)
    return list.filter((p) => plain(p.name).includes(q) || String(p.id) === q).slice(0, 24)
  }, [list, query])

  return (
    <div className="pkb-pick">
      <div className="pkb-pick-head">
        <div>
          <h2>Escolha seu Pokémon</h2>
          <p className="muted">O computador pega um adversário surpresa. Todos lutam no nível 50.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onPick(list[Math.floor(Math.random() * list.length)].id)}>
          🎲 Sortear para mim
        </button>
      </div>
      <ListSearch value={query} onChange={setQuery} placeholder="Buscar por nome ou número" label="Buscar Pokémon" />
      {shown.length === 0 && <p className="muted">Nenhum Pokémon com esse nome.</p>}
      <ul className="pk-grid">
        {shown.map((p) => (
          <li key={p.id}>
            <button type="button" className="pk-card" onClick={() => onPick(p.id)}>
              <PokeSprite id={p.id} alt="" />
              <span className="pk-name">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
