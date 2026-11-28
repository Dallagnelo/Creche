"""Turma 2.0 · Cidade das Flores por dentro: o Mercadinho (caixa vende e compra) e a Sorveteria Gelato (balcão).

Uso: python scripts/turma2-cidade-dentro.py   (lá fora fica em turma2-cidade.py)
Grava em src/lib/turma2/defaultMaps.json. As portas voltam para a calçada da avenida, na frente de cada loja.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import turma2_export as X  # noqa: E402

random.seed(21)
T = 16


def put(theme, name, tx, foot, depth=None, light=None, chao=False, at=None, dx=0, src='pecas', M=None, flip=False):
    """peça com o pé (fundo) na fileira "foot" e o meio em tx (em quadradinhos)"""
    r = X.LIB[src][theme][name]
    x = int(round(tx * T - r[2] / 2)) + dx
    y = foot * T - r[3]
    d = depth if depth is not None else (1 if r[3] <= 32 else 2)
    lt = [x + r[2] / 2 + light[0], y + r[3] + light[1], light[2], light[3]] if light else None
    o = M.obj(theme, name, x, y, d, light=lt, chao=chao, src=src, flip=flip)
    if at:
        o['at'] = at
    return o


# ================================================================== dentro: o Mercadinho
# (salas grandes, 24 x 18: enchem a tela do computador e do celular sem borda preta; a câmera segue você)
M = X.Map('mercado', 'Mercadinho', 24, 18, base='taco')
M.dentro = True
M.paint('parede_creme', [[y < 2 for x in range(24)] for y in range(18)])
for i, n in enumerate(['60', '62', '65', '68', '60', '62']):  # geladeiras na parede
    put('grocery_store', n, 2.5 + i * 2.8, 3, depth=1, src='moveis', M=M)
put('grocery_store', '201', 21.5, 4, depth=1, src='moveis', M=M)
shelves = ['98', '100', '102', '105']
for ax, foot in [(3, 8), (10, 8), (3, 13), (10, 13)]:  # corredores de prateleira
    for i, n in enumerate(shelves):
        put('grocery_store', n, ax + i, foot, depth=1, src='moveis', M=M)
put('grocery_store', '113', 16, 9, depth=1, src='moveis', M=M)
put('grocery_store', '115', 18, 9, depth=1, src='moveis', M=M)
put('grocery_store', '160', 19, 14, depth=1, at='loja', src='moveis', M=M)
put('grocery_store', '113', 15, 13, depth=1, src='moveis', M=M)
put('grocery_store', '115', 16.5, 13, depth=1, src='moveis', M=M)
put('grocery_store', '120', 4, 16, depth=1, src='moveis', M=M)
put('grocery_store', '120', 6, 16, depth=1, src='moveis', M=M)
put('living_room', '18', 1, 6, depth=1, src='moveis', M=M)
put('grocery_store', '10', 2, 16, depth=1, src='moveis', M=M)
M.light(6 * 16, 5 * 16, 100, '255,240,220')
M.light(17 * 16, 6 * 16, 100, '255,240,220')
M.light(8 * 16, 12 * 16, 100, '255,240,220')
M.light(19 * 16, 13 * 16, 90, '255,240,220')
M.npcs = [{'id': 'n1', 'x': 21, 'y': 13, 'c': {'corpo': 'body_06', 'olhos': 'eyes_07', 'cabelo': 'hairstyle_08_05', 'roupa': 'outfit_21_03'},
           'nome': 'Seu Tadeu', 'fala': 'Bem-vindo ao Mercadinho! No caixa eu compro e vendo de tudo.',
           'falaAmigo': 'Cliente fiel tem desconto no coração!', 'gosta': ['queijo', 'leite', 'ovo'], 'odeia': ['lixo'], 'modo': 'parado', 'dir': 'left'}]
# mais largo (32 x 18): o mesmo zoom de lá fora ainda enche a tela; mais um corredor e a banca de frutas
M.grow(32, 18, 4)
M.walls('parede_creme')
M.zone('ladrilho', 26, 6, 31, 15)
M.windows([1.8, 29.5])
M.piece('grocery_store', '60', 1.2, 3)
M.piece('grocery_store', '65', 3.6, 3)
for foot in (8, 13):
    for i, n in enumerate(shelves):
        M.piece('grocery_store', n, 0.5 + i, foot)
M.piece('grocery_store', '68', 28.4, 3)
M.piece('grocery_store', '62', 30.8, 3)
M.piece('grocery_store', '113', 27.5, 9)
M.piece('grocery_store', '115', 29.5, 9)
M.piece('grocery_store', '113', 27.5, 13)
M.piece('grocery_store', '115', 29.5, 13)
M.piece('living_room', '18', 31.2, 9)
for tx in (0.7, 31.4):
    M.piece('living_room', '13', tx, 18)
M.light(2 * 16, 10 * 16, 90, '255,240,220')
M.light(29 * 16, 11 * 16, 90, '255,240,220')
M.entrance(16, cor='cinza')
M.door(16, 17, 'cidade', 12, 16)  # sai na calçada, na frente da porta
M.spawn = [16, 16]
M.save(None)


# ================================================================== dentro: a Sorveteria
# Em cima o balcão comprido de sorvetes (com cardápios na parede); embaixo as mesinhas em fileiras.
S = X.Map('sorveteria', 'Sorveteria Gelato', 24, 18, base='xadrez')
S.dentro = True
S.paint('parede_creme', [[y < 2 for x in range(24)] for y in range(18)])
for i, n in enumerate(['29', '33', '38', '45', '49', '52']):  # vitrine dos sorvetes (balcão)
    put('ice_cream_shop', n, 3 + i, 5, depth=1, src='moveis', M=S, at='loja' if i == 2 else None)
put('ice_cream_shop', '2', 10, 5, depth=1, src='moveis', M=S)
put('ice_cream_shop', '12', 4, 2, depth=0, src='moveis', M=S)
put('ice_cream_shop', '13', 7, 2, depth=0, src='moveis', M=S)
put('ice_cream_shop', '101', 14, 4, depth=1, src='moveis', M=S)
put('ice_cream_shop', '102', 17, 4, depth=1, src='moveis', M=S)
put('ice_cream_shop', '14', 14, 1.7, depth=0, src='moveis', M=S)
put('ice_cream_shop', '15', 17, 1.7, depth=0, src='moveis', M=S)
put('living_room', '18', 20, 4, depth=1, src='moveis', M=S)
put('living_room', '18', 22.6, 4, depth=1, src='moveis', M=S)
put('ice_cream_shop', '16', 1.2, 4, depth=1, src='moveis', M=S)
for tx, ty in [(4, 9), (9, 9), (15, 9), (20, 9), (4, 13), (8, 13), (16, 13), (20, 13)]:
    put('ice_cream_shop', random.choice(['80', '84', '88', '92']), tx, ty, depth=1, src='moveis', M=S)
    put('ice_cream_shop', '76', tx - 1, ty, depth=1, src='moveis', M=S)
    put('ice_cream_shop', '76', tx + 1, ty, depth=1, src='moveis', M=S, flip=True)
put('ice_cream_shop', '18', 2, 16.6, depth=1, src='moveis', M=S)
put('ice_cream_shop', '19', 22, 16.6, depth=1, src='moveis', M=S)
put('ice_cream_shop', '74', 10, 16.5, depth=1, src='moveis', M=S)
put('living_room', '13', 12, 10, depth=1, src='moveis', M=S)
S.light(6 * 16, 5 * 16, 90, '255,220,235')
S.light(16 * 16, 5 * 16, 90, '255,220,235')
S.light(6 * 16, 12 * 16, 90, '255,220,235')
S.light(18 * 16, 12 * 16, 90, '255,220,235')
S.npcs = [{'id': 'n1', 'x': 5, 'y': 3, 'c': {'corpo': 'body_02', 'olhos': 'eyes_02', 'cabelo': 'hairstyle_13_03', 'roupa': 'outfit_06_01'},
           'nome': 'Bia', 'fala': 'Sorvete de morango é o campeão de vendas! No balcão dá para comprar e vender.',
           'falaAmigo': 'Inventei um sabor novo e você vai ser o primeiro a provar!', 'gosta': ['morango', 'melancia', 'leite'], 'odeia': ['rabanete'],
           'modo': 'parado', 'dir': 'down'}]
S.grow(32, 18, 4)
S.walls('parede_creme')
S.windows([2, 24.5, 29.5])
for tx, ty in [(2, 9), (2, 13), (30, 9), (30, 13)]:  # mesinhas dos lados
    S.piece('ice_cream_shop', random.choice(['80', '84', '88', '92']), tx, ty)
    S.piece('ice_cream_shop', '76', tx - 1, ty)
    S.piece('ice_cream_shop', '76', tx + 1, ty, flip=True)
S.piece('living_room', '14', 1, 5)
S.piece('ice_cream_shop', '16', 3, 5)
S.piece('living_room', '18', 31, 5)
for tx in (0.7, 31.4):
    S.piece('living_room', '13', tx, 18)
S.light(2 * 16, 11 * 16, 80, '255,220,235')
S.light(30 * 16, 11 * 16, 80, '255,220,235')
S.entrance(16)
S.door(16, 17, 'cidade', 19, 16)
S.spawn = [16, 16]
S.save(None)
