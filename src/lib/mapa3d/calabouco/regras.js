// Regras do mapa da masmorra que não são de luta: espinhos, baús, porta e vitória (sem React).
import { quadrado } from './mundo'

const CICLO_ESPINHO = 3 // segundos
const ESPINHO_EM_CIMA = 0.9 // segundos de cada ciclo com as pontas para fora
export const DANO_ESPINHO = 15
export const CURA_BAU = 40

/** Os espinhos estão para fora agora? (cada casa tem um atraso diferente: dá para passar no ritmo) */
export const espinhoAlto = (sp, tempo) => (tempo + sp.fase) % CICLO_ESPINHO < ESPINHO_EM_CIMA

/** O jogador está pisando num espinho que está para fora? */
export function pisandoEspinho(espinhos, x, z, tempo) {
  const q = quadrado(x, z)
  return espinhos.some((sp) => sp.col === q.col && sp.lin === q.lin && espinhoAlto(sp, tempo))
}

/** Baú mais perto (até 2 m) que ainda está fechado. */
export function bauPerto(baus, abertos, x, z) {
  return baus.find((b) => !abertos[b.id] && Math.hypot(b.x - x, b.z - 1 - z) < 2.2) ?? null
}
