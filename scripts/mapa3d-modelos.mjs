// Monta os modelos 3D do Mapa 3D a partir dos pacotes grátis da Kenney (licença CC0).
//
// Fontes (baixadas à parte, NÃO vão no repositório):
//   - Nature Kit 2.1 (kenney.nl/assets/nature-kit): pasta "Models/GLTF format"
//   - Starter Kit City Builder (github.com/KenneyNL/Starter-Kit-City-Builder): pasta "models" (casas)
//   - Starter Kit 3D Platformer (github.com/KenneyNL/Starter-Kit-3D-Platformer): pasta "models" (boneco)
//
// Como rodar (as ferramentas não ficam no package.json para não pesar a instalação):
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4
//   node scripts/mapa3d-modelos.mjs <natureKit> <cityBuilder> <platformer>
//
// Saída em public/mapa3d/: cenario.glb (natureza + casas, num arquivo só; cada modelo é o nó "M_<nome>")
// e boneco.glb (com as animações idle, walk e jump).
// Saem só "quantizados" (números menores), sem meshopt/draco: assim o site não precisa de WebAssembly,
// que a política de segurança (CSP do vercel.json) bloqueia. Com o gzip da Vercel ficam ~70 KB + 15 KB.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { dedup, mergeDocuments, prune, quantize, unpartition, weld } from '@gltf-transform/functions'
import path from 'node:path'

// Só os modelos usados no mapa (o resto do pacote fica de fora para o celular baixar pouco)
const NATUREZA = [
  'tree_default', 'tree_oak', 'tree_detailed', 'tree_fat', 'tree_pineRoundA', 'tree_pineTallA', 'tree_pineDefaultA', 'tree_palmTall',
  'stone_largeA', 'stone_largeC', 'stone_smallA',
  'flower_redA', 'flower_yellowA', 'flower_purpleA', 'plant_bush', 'plant_bushLarge', 'grass', 'grass_large',
  'log', 'stump_round', 'campfire_stones', 'tent_detailedOpen', 'fence_simple', 'sign', 'lily_large', 'canoe', 'mushroom_red', 'mushroom_tanGroup',
]
const CASAS = ['building-small-a', 'building-small-b', 'building-small-c', 'building-small-d']

const [natureDir, cityDir, platDir] = process.argv.slice(2)
if (!platDir) {
  console.error('uso: node scripts/mapa3d-modelos.mjs <natureKit> <cityBuilder> <platformer>')
  process.exit(1)
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const saida = path.resolve('public/mapa3d')

// Cada arquivo vira um nó com o nome do modelo, todos na mesma cena
async function juntar(arquivos) {
  const doc = await io.read(arquivos[0][1])
  const cena = doc.getRoot().listScenes()[0]
  const nomeia = (scene, nome) => {
    const raiz = doc.createNode(`M_${nome}`) // prefixo: o Three.js renomeia nomes repetidos, e o nome de dentro do modelo é igual
    for (const n of scene.listChildren()) raiz.addChild(n)
    return raiz
  }
  cena.addChild(nomeia(cena, arquivos[0][0]))
  for (const [nome, arq] of arquivos.slice(1)) {
    const outro = await io.read(arq)
    const mapa = mergeDocuments(doc, outro)
    const sc = mapa.get(outro.getRoot().listScenes()[0])
    cena.addChild(nomeia(sc, nome))
    sc.dispose()
  }
  return doc
}

// Kenney exporta "unlit" e metálico 1: sem isso a luz e as sombras do mapa não aparecem direito.
// As cores sem textura vêm em sRGB (como no programa de desenho), mas o glTF espera linear:
// convertendo, as árvores ficam com o verde do pacote em vez de um azul-claro desbotado.
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
function arrumaMateriais(doc) {
  for (const m of doc.getRoot().listMaterials()) {
    if (!m.getBaseColorTexture()) {
      const [r, g, b, a] = m.getBaseColorFactor()
      m.setBaseColorFactor([linear(r), linear(g), linear(b), a])
    }
    m.setMetallicFactor(0)
    m.setRoughnessFactor(1)
    m.setExtension('KHR_materials_unlit', null)
  }
  for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof KHRMaterialsUnlit) e.dispose()
}

async function finaliza(doc, nome) {
  arrumaMateriais(doc)
  await doc.transform(unpartition(), dedup(), weld(), prune(), quantize())
  await io.write(path.join(saida, nome), doc)
  console.log('ok', nome)
}

const cenario = await juntar([
  ...NATUREZA.map((n) => [n, path.join(natureDir, `${n}.glb`)]),
  ...CASAS.map((n) => [n, path.join(cityDir, `${n}.glb`)]),
])
await finaliza(cenario, 'cenario.glb')
await finaliza(await io.read(path.join(platDir, 'character.glb')), 'boneco.glb')
