// Bonecos que dá para escolher no Mapa 3D. Cada um diz qual arquivo carregar, o tamanho,
// o nome das animações dentro do arquivo (cada pacote chama de um jeito) e como luta na masmorra.
// Aventureiros e esqueletos: KayKit (Kay Lousberg, CC0). Robô: Kenney 3D Platformer (CC0).
import { ARMAS_PADRAO } from './calabouco/combate'

const KAYKIT = {
  parado: 'Idle', andar: 'Walking_A', correr: 'Running_A', pulo: 'Jump_Idle', festa: 'Cheer',
  ataque: '1H_Melee_Attack_Chop', defender: 'Blocking', apanhar: 'Hit_A', morrer: 'Death_A',
}
// esqueletos (KayKit Skeletons): andar arrastado de esqueleto; não têm "Blocking", só "Block"
const ESQUELETO = { ...KAYKIT, andar: 'Walking_D_Skeletons', defender: 'Block' }

// jeitos de lutar: perto (espada/machado), rápido (facas) e de longe (magia/besta)
const PERTO = ARMAS_PADRAO
const FORTE = { ...ARMAS_PADRAO, dano: 16, recarga: 0.75, duracao: 0.85 }
const RAPIDO = { ...ARMAS_PADRAO, dano: 8, recarga: 0.35, duracao: 0.55, golpeEm: 0.25 }
// de longe: o golpe solta um projétil (lib/mapa3d/calabouco/projeteis.js); alcance aqui só serve para mirar
const LONGE = { ...ARMAS_PADRAO, dano: 10, alcance: 8, recarga: 0.8, duracao: 0.8, golpeEm: 0.4 }
const MAGIA = { ...LONGE, projetil: 'magia', dano: 12, recarga: 0.9 }
const BESTA = { ...LONGE, projetil: 'flecha', golpeEm: 0.3 }

const kay = (id, nome, ataque, combate) => ({ id, nome, url: `/mapa3d/bonecos/${id}.glb`, escala: 0.85, anims: { ...KAYKIT, ataque }, combate })
const esq = (id, nome) => ({ id, nome, url: `/mapa3d/esqueletos/${id}.glb`, escala: 0.85, anims: ESQUELETO, combate: PERTO })

export const BONECOS = [
  kay('knight', 'Cavaleiro', '1H_Melee_Attack_Chop', PERTO),
  kay('barbarian', 'Bárbaro', '1H_Melee_Attack_Chop', FORTE),
  kay('mage', 'Mago', 'Spellcast_Shoot', MAGIA),
  kay('rogue', 'Ladino', 'Dualwield_Melee_Attack_Stab', RAPIDO),
  kay('rogue_hooded', 'Encapuzado', '1H_Ranged_Shoot', BESTA),
  esq('skeleton_warrior', 'Esqueleto guerreiro'),
  { ...esq('skeleton_mage', 'Esqueleto mago'), anims: { ...ESQUELETO, ataque: 'Spellcast_Shoot' }, combate: MAGIA },
  esq('skeleton_rogue', 'Esqueleto ladino'),
  esq('skeleton_minion', 'Esqueleto soldado'),
  {
    id: 'robo', nome: 'Robô', url: '/mapa3d/boneco.glb', escala: 1.5, combate: PERTO,
    // o robô não tem animação de luta: usa o pulo como golpe
    anims: { parado: 'idle', andar: 'walk', correr: 'walk', pulo: 'jump', festa: 'idle', ataque: 'jump', defender: 'idle', apanhar: 'jump', morrer: 'idle' },
  },
]

export const BONECO_PADRAO = 'knight'

export const acharBoneco = (id) => BONECOS.find((b) => b.id === id) ?? BONECOS.find((b) => b.id === BONECO_PADRAO)
