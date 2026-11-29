// Projéteis da masmorra (flecha da besta, bola de magia), sem React.
// Cada um é um objeto simples que anda em linha reta até bater num corpo ou na parede.
// Os do jogador ferem esqueletos; os dos esqueletos ferem o jogador.

export const TIPOS_PROJETIL = {
  flecha: { vel: 20, alcance: 12, raio: 0.35 },
  magia: { vel: 11, alcance: 11, raio: 0.45 },
}
const ALTURA = 1.1 // na altura do peito

let proximoId = 1

/** Solta um projétil de `de` (x, z, rot) para a frente. */
export function criarProjetil({ tipo, dono, x, z, rot, dano }) {
  const t = TIPOS_PROJETIL[tipo]
  const dx = Math.sin(rot)
  const dz = Math.cos(rot)
  return {
    id: proximoId++, tipo, dono, dano, rot, dx, dz, y: ALTURA,
    x: x + dx * 0.7, z: z + dz * 0.7, // sai um pouco à frente do corpo
    resta: t.alcance, vivo: true, fim: 0, // fim: tempo do "puf" depois de bater
  }
}

/**
 * Anda os projéteis um quadro. `corpoDoMob(m)` é o raio do esqueleto; `parede(x,z)` diz se é duro.
 * Devolve os acertos: [{ projetil, mob }] (mob ferido) ou [{ projetil, jogador: true }].
 */
export function atualizarProjeteis(lista, dt, { mobs, jogador, corpoDoMob, parede }) {
  const acertos = []
  for (const p of lista) {
    if (!p.vivo) {
      p.fim -= dt
      continue
    }
    const t = TIPOS_PROJETIL[p.tipo]
    // passos curtos para não atravessar um esqueleto ou parede fina num quadro lento
    const passos = Math.max(1, Math.ceil((t.vel * dt) / 0.4))
    const d = (t.vel * dt) / passos
    for (let i = 0; i < passos && p.vivo; i++) {
      p.x += p.dx * d
      p.z += p.dz * d
      p.resta -= d
      if (p.dono === 'jogador') {
        const alvo = mobs.find((m) => m.estado !== 'morto' && Math.hypot(m.x - p.x, m.z - p.z) < corpoDoMob(m) + t.raio)
        if (alvo) acertos.push({ projetil: p, mob: alvo })
        if (alvo) parar(p)
      } else if (!jogador.morto && Math.hypot(jogador.x - p.x, jogador.z - p.z) < 0.45 + t.raio) {
        acertos.push({ projetil: p, jogador: true })
        parar(p)
      }
      if (p.vivo && (p.resta <= 0 || parede(p.x, p.z))) parar(p)
    }
  }
  // tira os que já sumiram
  for (let i = lista.length - 1; i >= 0; i--) if (!lista[i].vivo && lista[i].fim <= 0) lista.splice(i, 1)
  return acertos
}

function parar(p) {
  p.vivo = false
  p.fim = 0.25
}
