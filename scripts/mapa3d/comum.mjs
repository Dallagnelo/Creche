// Peças comuns dos scripts que preparam os modelos 3D (mapa3d-modelos.mjs e mapa3d-masmorra.mjs).
// Precisa de: npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, mergeDocuments, prune, quantize, unpartition, weld } from '@gltf-transform/functions'
import fs from 'node:fs'
import path from 'node:path'

export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

// Cada arquivo vira um nó com o nome do modelo, todos na mesma cena
export async function juntar(arquivos) {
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

/** Deixa só as animações da lista (o resto pesa muito: cada uma tem dados para todos os ossos). */
export function soAnimacoes(doc, manter) {
  for (const a of doc.getRoot().listAnimations()) {
    if (manter.includes(a.getName())) continue
    // apaga as partes também: sem isso os dados da animação continuam no arquivo.
    // Os dados (accessors) em si ficam para o prune(), porque alguns são divididos com as que ficam.
    for (const s of a.listSamplers()) s.dispose()
    for (const c of a.listChannels()) c.dispose()
    a.dispose()
  }
}

/** Enxuga e grava: um buffer só, sem repetidos, números menores ("quantize"). */
export async function gravar(doc, arquivo) {
  await doc.transform(unpartition(), dedup(), weld(), prune(), quantize())
  fs.mkdirSync(path.dirname(arquivo), { recursive: true })
  await io.write(arquivo, doc)
  console.log('ok', path.relative(process.cwd(), arquivo))
}
