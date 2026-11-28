// Contas do combate do jogador na masmorra (sem React).

/** Força de cada boneco: dano, alcance (m), cone (cosseno do ângulo: 0.5 = 60° para cada lado). */
export const ARMAS_PADRAO = { dano: 12, alcance: 2.2, cone: 0.4, golpeEm: 0.35, duracao: 0.75, recarga: 0.55 }

export const VIDA_JOGADOR = 100
export const RENASCE_JOGADOR = 4 // segundos caído antes de voltar ao começo
export const DEFESA = 0.2 // defendendo, leva só 20% do dano (e só do que vem pela frente)

/** Quais esqueletos o golpe pega: vivos, perto e na frente do jogador.
 *  `corpo(m)` é o raio do corpo do esqueleto: o chefe é grande e para mais longe, então conta a partir da pele. */
export function alvosDoGolpe(jogador, mobs, arma, corpo = () => 0.5) {
  const fx = Math.sin(jogador.rot)
  const fz = Math.cos(jogador.rot)
  return mobs.filter((m) => {
    if (m.estado === 'morto') return false
    const dx = m.x - jogador.x
    const dz = m.z - jogador.z
    const d = Math.hypot(dx, dz)
    if (d > arma.alcance + corpo(m)) return false
    return d < 0.8 || (dx * fx + dz * fz) / d > arma.cone
  })
}

/** Dano que o jogador leva, contando a defesa (escudo só protege pela frente). */
export function danoRecebido(jogador, de, dano) {
  if (!jogador.defendendo) return dano
  const frente = Math.cos(Math.atan2(de.x - jogador.x, de.z - jogador.z) - jogador.rot) > 0.2
  return frente ? Math.round(dano * DEFESA) : dano
}
