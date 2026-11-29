import { useFrame } from '@react-three/fiber'
import { CURA_BAU, DANO_ESPINHO, bauPerto, pisandoEspinho } from '../../../lib/mapa3d/calabouco/regras'
import { atualizarMob, corpoDoMob } from '../../../lib/mapa3d/calabouco/mobs'
import { MUNDO, bateuNaParede } from '../../../lib/mapa3d/calabouco/mundo'
import { atualizarProjeteis, criarProjetil } from '../../../lib/mapa3d/calabouco/projeteis'

// O "relógio" da masmorra: a cada quadro roda a IA dos esqueletos, os projéteis, os espinhos, os baús,
// treme a câmera quando o jogador apanha e atualiza o placar da tela.
export default function ControleJogo({ api }) {
  const { jogo, mover, sincronizar, receberDano, avisar, ferir } = api
  useFrame(({ camera }, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05)
    const g = jogo.current
    const j = g.jogador
    g.tempo += dt

    for (const m of g.mobs) {
      const ev = atualizarMob(m, j, dt, mover, g.mobs)
      if (ev?.tipo === 'golpe') receberDano(ev.dano, ev.de)
      else if (ev?.tipo === 'tiro') g.projeteis.push(criarProjetil({ tipo: ev.projetil, dono: 'mob', x: m.x, z: m.z, rot: m.rot, dano: ev.dano }))
    }

    // flechas e magias voando
    const parede = (x, z) => bateuNaParede(g, x, z)
    for (const a of atualizarProjeteis(g.projeteis, dt, { mobs: g.mobs, jogador: j, corpoDoMob, parede })) {
      if (a.mob) ferir(a.mob, a.projetil.dano)
      else receberDano(a.projetil.dano, a.projetil) // a defesa olha de onde veio
    }

    // espinhos: dano de novo só depois de 1 s
    g.espinhoCd -= dt
    if (!j.morto && g.espinhoCd <= 0 && pisandoEspinho(MUNDO.espinhos, j.x, j.z, g.tempo)) {
      g.espinhoCd = 1
      receberDano(DANO_ESPINHO, null)
    }

    // baús: abrem quando o jogador chega perto (o de ouro só depois do chefe)
    const bau = !j.morto && bauPerto(MUNDO.baus, g.bausAbertos, j.x, j.z)
    if (bau) {
      if (bau.ouro && !g.chefeVencido) {
        if (!g.avisouOuro) avisar('Este baú só abre depois de derrotar o Rei Esqueleto.')
        g.avisouOuro = true
      } else {
        g.bausAbertos[bau.id] = true
        j.vida = Math.min(j.vidaMax, j.vida + (bau.ouro ? j.vidaMax : CURA_BAU))
        if (bau.ouro) {
          g.terminou = true
          avisar('🏆 Masmorra concluída! Parabéns!', 8)
        } else avisar(`Baú aberto: +${CURA_BAU} de vida`)
      }
    }

    // tremidinha da câmera quando apanha
    if (g.tremor > 0) {
      camera.position.x += (Math.random() - 0.5) * g.tremor
      camera.position.y += (Math.random() - 0.5) * g.tremor
      g.tremor = Math.max(0, g.tremor - dt * 1.5)
    }
    sincronizar()
  })
  return null
}
