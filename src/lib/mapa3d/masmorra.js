// Peças dos packs KayKit Dungeon Remastered e Skeletons (Kay Lousberg, CC0), prontas para o Mapa 3D.
// Os arquivos ficam em public/mapa3d/ e só baixam quando algum mapa usar (ver scripts/mapa3d-masmorra.mjs).
import catalogo from './catalogoMasmorra.json'

/** Grupos da masmorra e o nome de cada peça: { estrutura: ['wall', 'floor_tile_large', ...], moveis: [...], ... } */
export const PECAS_MASMORRA = catalogo.masmorra

/** Arquivo de um grupo (estrutura, moveis, objetos, bandeiras). Use com usePecas(url) e pegue a peça pelo nome. */
export const urlMasmorra = (grupo) => `/mapa3d/masmorra/${grupo}.glb`

/** Em qual grupo está uma peça ("chest" → "moveis"). */
export const grupoDaPeca = (nome) => Object.keys(PECAS_MASMORRA).find((g) => PECAS_MASMORRA[g].includes(nome))

/** Esqueletos animados e as animações que ficaram neles. */
export const ESQUELETOS = catalogo.esqueletos
export const ANIMACOES_ESQUELETOS = catalogo.animacoesEsqueletos
export const urlEsqueleto = (nome) => `/mapa3d/esqueletos/${nome}.glb`

/** Armas soltas dos esqueletos (escudos, machado, besta, cajado...), para pôr no osso "handslot.r"/"handslot.l". */
export const ARMAS_ESQUELETOS = catalogo.armasEsqueletos
export const urlArmaEsqueleto = (nome) => `/mapa3d/esqueletos/armas/${nome}.glb`
