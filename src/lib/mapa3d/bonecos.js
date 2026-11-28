// Bonecos que dá para escolher no Mapa 3D. Cada um diz qual arquivo carregar, o tamanho
// e o nome das animações dentro do arquivo (cada pacote chama de um jeito).
// Aventureiros e esqueletos: KayKit (Kay Lousberg, CC0). Robô: Kenney 3D Platformer (CC0).
const KAYKIT = { parado: 'Idle', andar: 'Walking_A', correr: 'Running_A', pulo: 'Jump_Idle', festa: 'Cheer' }
// esqueletos (KayKit Skeletons): andar arrastado de esqueleto
const ESQUELETO = { ...KAYKIT, andar: 'Walking_D_Skeletons' }

export const BONECOS = [
  { id: 'knight', nome: 'Cavaleiro', url: '/mapa3d/bonecos/knight.glb', escala: 0.85, anims: KAYKIT },
  { id: 'barbarian', nome: 'Bárbaro', url: '/mapa3d/bonecos/barbarian.glb', escala: 0.85, anims: KAYKIT },
  { id: 'mage', nome: 'Mago', url: '/mapa3d/bonecos/mage.glb', escala: 0.85, anims: KAYKIT },
  { id: 'rogue', nome: 'Ladino', url: '/mapa3d/bonecos/rogue.glb', escala: 0.85, anims: KAYKIT },
  { id: 'rogue_hooded', nome: 'Encapuzado', url: '/mapa3d/bonecos/rogue_hooded.glb', escala: 0.85, anims: KAYKIT },
  { id: 'skeleton_warrior', nome: 'Esqueleto guerreiro', url: '/mapa3d/esqueletos/skeleton_warrior.glb', escala: 0.85, anims: ESQUELETO },
  { id: 'skeleton_mage', nome: 'Esqueleto mago', url: '/mapa3d/esqueletos/skeleton_mage.glb', escala: 0.85, anims: ESQUELETO },
  { id: 'skeleton_rogue', nome: 'Esqueleto ladino', url: '/mapa3d/esqueletos/skeleton_rogue.glb', escala: 0.85, anims: ESQUELETO },
  { id: 'skeleton_minion', nome: 'Esqueleto soldado', url: '/mapa3d/esqueletos/skeleton_minion.glb', escala: 0.85, anims: ESQUELETO },
  { id: 'robo', nome: 'Robô', url: '/mapa3d/boneco.glb', escala: 1.5, anims: { parado: 'idle', andar: 'walk', correr: 'walk', pulo: 'jump', festa: 'idle' } },
]

export const BONECO_PADRAO = 'knight'

export const acharBoneco = (id) => BONECOS.find((b) => b.id === id) ?? BONECOS.find((b) => b.id === BONECO_PADRAO)
