// Esqueletos da masmorra: tipos e a "cabeça" deles (IA simples), sem React.
// Cada esqueleto é um objeto simples (posição, vida, estado). O desenho só lê esses dados.
// No multijogador, quem manda nos esqueletos (o "host") roda atualizarMob e manda o resultado aos outros.

const ESQ = '/mapa3d/esqueletos/'
const ARMA = '/mapa3d/esqueletos/armas/'
// nomes das animações do pack KayKit Skeletons (ver scripts/mapa3d-masmorra.mjs)
const ANIMS = {
  parado: 'Idle_Combat', andar: 'Walking_D_Skeletons', correr: 'Running_A', ataque: '1H_Melee_Attack_Chop',
  apanhar: 'Hit_A', morrer: 'Death_C_Skeletons', dormindo: 'Skeletons_Inactive_Floor_Pose', acordar: 'Skeletons_Awaken_Floor',
  provocar: 'Taunt',
}

export const TIPOS_MOB = {
  soldado: {
    nome: 'Esqueleto', url: `${ESQ}skeleton_minion.glb`, escala: 0.85, vida: 30, dano: 10, vel: 2.4,
    visao: 9, alcance: 1.7, recarga: 1.6, golpeEm: 0.45, duracaoAtaque: 1.0, renasce: 40,
    armas: [{ url: `${ARMA}skeleton_blade.glb`, osso: 'handslot.r' }], anims: ANIMS,
  },
  ladino: {
    nome: 'Esqueleto ladino', url: `${ESQ}skeleton_rogue.glb`, escala: 0.85, vida: 24, dano: 8, vel: 3.2,
    visao: 11, alcance: 1.6, recarga: 1.1, golpeEm: 0.4, duracaoAtaque: 0.9, renasce: 40,
    armas: [{ url: `${ARMA}skeleton_axe.glb`, osso: 'handslot.r' }], anims: ANIMS,
  },
  // fica longe e atira bolas de magia (o projétil sai em lib/mapa3d/calabouco/projeteis.js)
  mago: {
    nome: 'Esqueleto mago', url: `${ESQ}skeleton_mage.glb`, escala: 0.85, vida: 22, dano: 9, vel: 2.0,
    visao: 12, alcance: 7, recarga: 2.4, golpeEm: 0.5, duracaoAtaque: 1.0, renasce: 40, projetil: 'magia',
    armas: [{ url: `${ARMA}skeleton_staff.glb`, osso: 'handslot.r' }], anims: { ...ANIMS, ataque: 'Spellcast_Shoot' },
  },
  chefe: {
    nome: 'Rei Esqueleto', url: `${ESQ}skeleton_warrior.glb`, escala: 1.5, vida: 260, dano: 22, vel: 2.2,
    visao: 13, alcance: 2.3, recarga: 2.0, golpeEm: 0.55, duracaoAtaque: 1.2, renasce: 0, // chefe não volta
    armas: [
      { url: `${ARMA}skeleton_axe.glb`, osso: 'handslot.r' },
      { url: `${ARMA}skeleton_shield_large_a.glb`, osso: 'handslot.l' },
    ],
    anims: { ...ANIMS, ataque: '2H_Melee_Attack_Chop', parado: 'Idle' },
    resistente: true, // golpe não interrompe o ataque dele
  },
}

/** Raio do corpo do esqueleto (o chefe é 1,5x maior): golpes e projéteis acertam a pele, não o centro. */
export const corpoDoMob = (m) => 0.5 * (TIPOS_MOB[m.tipo]?.escala ?? 1)

/** Esqueletos novos a partir dos pontos da planta. */
export function criarMobs(spawns) {
  return spawns.map((s) => novoMob(s))
}

function novoMob(s) {
  const t = TIPOS_MOB[s.tipo]
  return {
    id: s.id, tipo: s.tipo, casa: { x: s.x, z: s.z }, x: s.x, z: s.z, rot: Math.PI * ((s.x + s.z) % 4) / 2,
    vida: t.vida, vidaMax: t.vida, estado: 'dormindo', t: 0, recarga: 0, golpeou: false,
    anim: { vel: 0, acao: 'dormindo', acaoId: 1 },
  }
}

const angulo = (de, para) => Math.atan2(para.x - de.x, para.z - de.z)
function virar(m, alvo, dt, rapidez = 8) {
  let dif = alvo - m.rot
  dif = Math.atan2(Math.sin(dif), Math.cos(dif))
  m.rot += dif * Math.min(1, dt * rapidez)
}
function acao(m, nome) {
  m.anim.acao = nome
  m.anim.acaoId++
}

/**
 * Um passo da IA. `jogador` = { x, z, morto }. `mover(x,z,nx,nz)` respeita as paredes.
 * Devolve um evento quando o golpe acerta: { tipo: 'golpe', dano, de: mob },
 * ou quando um esqueleto de longe atira: { tipo: 'tiro', projetil, dano, de: mob }.
 */
export function atualizarMob(m, jogador, dt, mover, outros) {
  const t = TIPOS_MOB[m.tipo]
  m.t -= dt
  m.recarga -= dt
  const dist = Math.hypot(jogador.x - m.x, jogador.z - m.z)
  let evento = null

  switch (m.estado) {
    case 'morto':
      if (t.renasce && m.t <= 0) {
        // volta a dormir em casa; o objeto da animação é o mesmo (o desenho guarda a referência)
        const anim = m.anim
        const novo = novoMob({ id: m.id, tipo: m.tipo, x: m.casa.x, z: m.casa.z })
        Object.assign(m, novo, { anim: Object.assign(anim, novo.anim, { acaoId: anim.acaoId + 1 }) })
      }
      return null
    case 'dormindo':
      // deitado no chão até alguém chegar perto
      if (!jogador.morto && dist < t.visao * 0.8) {
        m.estado = 'acordando'
        m.t = 1.7
        acao(m, 'acordar')
      }
      return null
    case 'acordando':
    case 'apanhar':
      if (m.t <= 0) {
        m.estado = 'ativo'
        m.anim.acao = null
      }
      return null
    case 'atacando':
      virar(m, angulo(m, jogador), dt, 4)
      if (!m.golpeou && m.t <= t.duracaoAtaque - t.golpeEm) {
        m.golpeou = true
        const frente = Math.cos(angulo(m, jogador) - m.rot) > 0.3
        if (t.projetil) {
          m.rot = angulo(m, jogador) // mira na hora de soltar
          if (!jogador.morto) evento = { tipo: 'tiro', projetil: t.projetil, dano: t.dano, de: m }
        } else if (!jogador.morto && dist < t.alcance + 0.6 && frente) {
          // acerta se o jogador ainda está perto e na frente
          evento = { tipo: 'golpe', dano: t.dano, de: m }
        }
      }
      if (m.t <= 0) {
        m.estado = 'ativo'
        m.anim.acao = null
      }
      return evento
    default:
      break
  }

  // ativo: persegue, ataca ou volta para casa
  m.anim.vel = 0
  if (!jogador.morto && dist < t.visao) {
    virar(m, angulo(m, jogador), dt)
    if (dist <= t.alcance) {
      if (m.recarga <= 0) {
        m.estado = 'atacando'
        m.t = t.duracaoAtaque
        m.recarga = t.recarga
        m.golpeou = false
        acao(m, 'ataque')
      }
    } else {
      andar(m, jogador, t.vel, dt, mover, outros)
    }
  } else if (Math.hypot(m.casa.x - m.x, m.casa.z - m.z) > 0.6) {
    virar(m, angulo(m, m.casa), dt)
    andar(m, m.casa, t.vel * 0.6, dt, mover, outros)
  }
  return null
}

function andar(m, alvo, vel, dt, mover, outros) {
  const d = Math.hypot(alvo.x - m.x, alvo.z - m.z) || 1
  let dx = (alvo.x - m.x) / d
  let dz = (alvo.z - m.z) / d
  // afasta dos outros esqueletos para não virarem um bolo só
  for (const o of outros) {
    if (o === m || o.estado === 'morto') continue
    const ox = m.x - o.x
    const oz = m.z - o.z
    const od = Math.hypot(ox, oz)
    if (od > 0.01 && od < 1.4) {
      dx += (ox / od) * 0.8
      dz += (oz / od) * 0.8
    }
  }
  const n = Math.hypot(dx, dz) || 1
  ;[m.x, m.z] = mover(m.x, m.z, m.x + (dx / n) * vel * dt, m.z + (dz / n) * vel * dt)
  m.anim.vel = vel
}

/** Esqueleto leva um golpe. Devolve true se morreu agora. */
export function ferirMob(m, dano) {
  if (m.estado === 'morto') return false
  const t = TIPOS_MOB[m.tipo]
  m.vida -= dano
  if (m.vida <= 0) {
    m.vida = 0
    m.estado = 'morto'
    m.t = t.renasce
    m.anim.vel = 0
    acao(m, 'morrer')
    return true
  }
  if (m.estado === 'dormindo') {
    m.estado = 'acordando'
    m.t = 1.7
    acao(m, 'acordar')
  } else if (!t.resistente || m.estado !== 'atacando') {
    m.estado = 'apanhar'
    m.t = 0.45
    acao(m, 'apanhar')
  }
  return false
}
