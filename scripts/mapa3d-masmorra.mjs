// Prepara os packs grátis da KayKit (Kay Lousberg, licença CC0) para o Mapa 3D:
//   - Dungeon Remastered 1.0 (github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0,
//     o mesmo da itch.io/kaykit-dungeon-pack): pasta "addons/kaykit_dungeon_remastered/Assets/gltf"
//   - Skeletons 1.0 (github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0,
//     o mesmo da itch.io/kaykit-skeletons): pasta "addons/kaykit_character_pack_skeletons"
//
// Como rodar (ferramentas: ver scripts/mapa3d/comum.mjs):
//   node scripts/mapa3d-masmorra.mjs <pastaGltfDungeon> <pastaSkeletons>
//
// Saída:
//   public/mapa3d/masmorra/<grupo>.glb   peças da masmorra juntadas por assunto (cada peça é o nó "M_<nome>"),
//                                        e "interativos" tem as peças com parte que mexe (chest_lid, wall_doorway_door, spikes),
//                                        para baixar só o grupo que o mapa usar
//   public/mapa3d/esqueletos/<nome>.glb  os 4 esqueletos, animados (só as animações da lista abaixo)
//   public/mapa3d/esqueletos/armas/<nome>.glb  armas soltas dos esqueletos (para pôr na mão pelo osso "handslot")
//   src/lib/mapa3d/catalogoMasmorra.json lista do que tem em cada arquivo (o código lê daqui)
import fs from 'node:fs'
import path from 'node:path'
import { gravar, io, juntar, soAnimacoes } from './mapa3d/comum.mjs'

// grupo de cada peça pelo começo do nome
const GRUPOS = [
  // peças com parte que mexe (tampa do baú, porta, espinhos): o código anima essa parte pelo nome
  ['interativos', /^(chest|floor_tile_big_spikes|wall_doorway)/],
  ['estrutura', /^(wall|floor|stairs|pillar|column|barrier|rubble)/],
  ['bandeiras', /^banner/],
  ['moveis', /^(table|chair|stool|bed|shelf|shelves|barrel|keg|box|crates|trunk|chest)/],
  ['objetos', /./], // o resto: garrafas, velas, moedas, chaves, pratos, tochas, escudos de parede
]

// Animações que ficam nos esqueletos (o pack tem 95): andar, atacar, apanhar, morrer e as de esqueleto
// (levantar do chão, voltar a montar), pensando em inimigos de masmorra.
const ANIM_ESQUELETOS = [
  'Idle', 'Idle_Combat', 'Walking_A', 'Walking_D_Skeletons', 'Running_A', 'Jump_Idle',
  '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Chop', '1H_Ranged_Shoot', 'Spellcast_Shoot',
  'Block', 'Hit_A', 'Death_A', 'Death_C_Skeletons', 'Death_C_Skeletons_Resurrect',
  'Skeletons_Awaken_Floor', 'Skeletons_Inactive_Floor_Pose', 'Spawn_Ground_Skeletons', 'Taunt', 'Cheer',
]

const [dungeonDir, skelDir] = process.argv.slice(2)
if (!skelDir) {
  console.error('uso: node scripts/mapa3d-masmorra.mjs <pastaGltfDungeon> <pastaSkeletons>')
  process.exit(1)
}
const saida = path.resolve('public/mapa3d')
const catalogo = { masmorra: {}, esqueletos: [], armasEsqueletos: [], animacoesEsqueletos: ANIM_ESQUELETOS }

// Masmorra: separa por grupo e junta cada grupo num arquivo (a textura é uma só para todos)
const pecas = fs
  .readdirSync(dungeonDir)
  .filter((f) => f.endsWith('.glb'))
  .map((f) => f.replace(/(\.gltf)?\.glb$/, ''))
  .sort()
for (const [grupo, regra] of GRUPOS) {
  const doGrupo = pecas.filter((p) => regra.test(p) && !Object.values(catalogo.masmorra).flat().includes(p))
  catalogo.masmorra[grupo] = doGrupo
  const arquivo = (p) => path.join(dungeonDir, fs.existsSync(path.join(dungeonDir, `${p}.gltf.glb`)) ? `${p}.gltf.glb` : `${p}.glb`)
  const doc = await juntar(doGrupo.map((p) => [p, arquivo(p)]))
  await gravar(doc, path.join(saida, 'masmorra', `${grupo}.glb`))
}

// Esqueletos: personagens com as animações escolhidas
const charDir = path.join(skelDir, 'Characters', 'gltf')
for (const f of fs.readdirSync(charDir).filter((f) => f.endsWith('.glb')).sort()) {
  const nome = f.replace('.glb', '').toLowerCase()
  const doc = await io.read(path.join(charDir, f))
  soAnimacoes(doc, ANIM_ESQUELETOS)
  await gravar(doc, path.join(saida, 'esqueletos', `${nome}.glb`))
  catalogo.esqueletos.push(nome)
}

// Armas dos esqueletos (vêm em .gltf + .bin + textura; viram um .glb cada)
const armaDir = path.join(skelDir, 'Assets', 'gltf')
for (const f of fs.readdirSync(armaDir).filter((f) => f.endsWith('.gltf')).sort()) {
  const nome = f.replace('.gltf', '').toLowerCase()
  await gravar(await io.read(path.join(armaDir, f)), path.join(saida, 'esqueletos', 'armas', `${nome}.glb`))
  catalogo.armasEsqueletos.push(nome)
}

fs.writeFileSync(path.resolve('src/lib/mapa3d/catalogoMasmorra.json'), JSON.stringify(catalogo, null, 2) + '\n')
console.log('ok catálogo')
