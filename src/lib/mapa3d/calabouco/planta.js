// Planta da mini masmorra, desenhada em texto. Cada letra é um quadrado de 4 x 4 metros
// (o tamanho do chão e da parede do pack KayKit Dungeon). A linha de cima é o norte.
//
//   #  pedra (não anda; vira parede onde encosta em chão)
//   .  chão          S  começo do jogador        D  porta do chefe (abre com esqueletos derrotados)
//   m  esqueleto soldado (dorme no chão até alguém chegar)    r  esqueleto ladino
//   w  esqueleto mago (atira magia de longe)
//   B  chefe (esqueleto guerreiro grande)    x  espinhos que sobem e descem
//   C  baú (cura)    G  baú de ouro (abre depois do chefe)    P  pilar
//
// Caminho: sala do começo (sul) → corredor → salas do oeste e do leste (baús) →
// salão dos pilares com espinhos → porta → sala do chefe (norte).
// Pensando no multijogador (até 10): salas largas e corredores de 1 quadrado (4 m), cabe gente.
export const PLANTA = [
  '#######################',
  '#########.....#########',
  '#########..B..#########',
  '#########.....#########',
  '#########..G..#########',
  '###########D###########',
  '###########.###########',
  '#####......w......#####',
  '#####.P..m...m..P.#####',
  '#####....x.x.x....#####',
  '#####.P..r...r..P.#####',
  '#####.............#####',
  '###########.###########',
  '#.....#####.#####.....#',
  '#..m..#####.#####..r..#',
  '#...........m.........#',
  '#..C..#####.#####..m..#',
  '#.....#####.#####..C.w#',
  '###########.###########',
  '##########...##########',
  '##########.S.##########',
  '##########...##########',
  '#######################',
]

export const LADO = 4 // metros por quadrado

/** Salas com luz própria (centro em quadrados): uma luz quente por sala, além da do jogador. */
export const LUZES = [
  { col: 11, lin: 2.5 }, // chefe
  { col: 11, lin: 9 }, // salão dos pilares
  { col: 3, lin: 15 }, // oeste
  { col: 19, lin: 15 }, // leste
  { col: 11, lin: 20 }, // começo
]

/** Quantos esqueletos derrotar para a porta do chefe abrir. */
export const ABATES_PORTA = 6
