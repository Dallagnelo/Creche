"""Turma 2.0 · mapa "Cidade das Flores" (lá fora), no formato do editor.

Uso: python scripts/turma2-cidade.py   (depois do turma2-pes.py; os interiores ficam em turma2-cidade-dentro.py)
Grava em src/lib/turma2/defaultMaps.json (dá para abrir e mexer no editor de mapas).

Como a cidade é montada (cada rua começa e termina em algum lugar):
- Avenida das Flores (leste-oeste, mão dupla): vem de fora pela borda oeste e termina numa ROTATÓRIA
  no leste. Os carros vão pela faixa de baixo, dão a volta no canteiro e voltam pela de cima (trafficTurn.js).
- Da rotatória para o leste só sai uma estrada de terra (balizadores: carro não passa; cancela fechada por enquanto).
- Rua do Bosque (norte-sul): sai da avenida num T, de frente para a torre do relógio, e desce até o
  estacionamento do bosque. Lá o asfalto acaba e começa a trilha de terra (cancela fechada por enquanto).
Desde 2026-11-28 a Cidade é o único mapa do jogo (o Vitor mandou apagar os outros); o jogo começa aqui.
- Calçadas com meio-fio em todas as ruas; faixas de pedestre nos três pontos de travessia.
Zonas: em cima, as lojas de frente para a avenida; embaixo à esquerda, a Praça das Flores (chafariz, lago
com patos, parquinho, quiosques); embaixo à direita, as casas de frente para a Vila dos Ipês (rua de pedestre).
Pensado para até 10 jogadores: calçadas de 2, praça larga, nada de passagem de 1 quadradinho.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import turma2_export as X  # noqa: E402
from turma2_cidade_mapa import (W, H, AV, SW_N, SW_S, RB, RC, ST, LOT, TRAIL_E, TRAIL_S, PARK, LANE, paint_ground)  # noqa: E402

random.seed(21)
T = 16
E = X.Map('cidade', 'Cidade das Flores', W, H)


def put(theme, name, tx, foot, depth=None, light=None, chao=False, at=None, dx=0, dy=0, src='pecas', flip=False):
    """peça com o pé (fundo) na fileira "foot" e o meio em tx (em quadradinhos)"""
    r = X.LIB[src][theme][name]
    x = int(round(tx * T - r[2] / 2)) + dx
    y = int(round(foot * T - r[3])) + dy
    d = depth if depth is not None else (1 if r[3] <= 32 else 2)
    lt = [x + r[2] / 2 + light[0], y + r[3] + light[1], light[2], light[3]] if light else None
    o = E.obj(theme, name, x, y, d, light=lt, chao=chao, src=src, flip=flip)
    if at:
        o['at'] = at
    return o


def building(theme, name, x0, foot, light=None, px=None):
    """prédio alinhado à grade: canto esquerdo na coluna x0 (ou em px); bloqueia o desenho inteiro"""
    r = X.LIB['pecas'][theme][name]
    return E.obj(theme, name, px if px is not None else x0 * T, foot * T - r[3], -(-r[3] // T), light=light)


def anim(name, tx, foot, d=0, when='', light=None, fps=8):
    r = X.LIB['anims'][name]
    x = int(round(tx * T - r[3] / 2))
    y = int(round(foot * T - r[4]))
    lt = [x + r[3] / 2 + light[0], y + r[4] + light[1], light[2], light[3]] if light else None
    return E.anim(name, x, y, r[3], r[5], fps, d, when=when, light=lt)


def tree(tx, foot, kind=None, d=2):
    put('fazenda_arvores', kind or random.choice(['tree_oak_green_big', 'tree_pine_green_big', 'tree_birch_green_big', 'tree_oak_green_medium']), tx, foot, depth=d)


LAMP = [0, -42, 72, '255,226,160']
LAMP_PARK = [0, -26, 60, '255,226,160']

# ================================================================== chão (ruas, calçadas, praça, trilhas): turma2_cidade_mapa.py
paint_ground(E)

# faixas de pedestre (peças do pacote por cima do asfalto): barras deitadas atravessando a avenida,
# barras em pé atravessando a Rua do Bosque
CROSS_AV = [12, 40]  # coluna da esquerda de cada travessia da avenida (2 de largura)
for cx in CROSS_AV:
    for y in range(AV[0], AV[1] + 1):
        E.obj('city_terrains', 'sidewalk_1_30', cx * T, y * T, 0, chao=True)
for x in range(ST[0], ST[1] + 1):
    E.obj('city_terrains', 'sidewalk_1_34', x * T, (SW_S[1] + 1) * T, 0, chao=True)

# ================================================================== lojas de frente para a avenida (pé na fileira 16)
F = SW_N[0]
building('generic_building', 'hardware_store_example', 0, F, light=[4 * T, (F - 1) * T, 46, '255,220,160'])
building('shopping_center_and_markets', 'market_big_1', 9, F, light=[12.5 * T, (F - 1) * T, 50, '255,220,160'])
E.door(12, F - 1, 'mercado', 16, 16)
building('shopping_center_and_markets', 'market_small_1', 17, F, light=[19.5 * T, (F - 1) * T, 44, '255,200,220'])
E.door(19, F - 1, 'sorveteria', 16, 16)
building('shopping_center_and_markets', 'market_small_5', 22, F, light=[24.5 * T, (F - 1) * T, 40, '255,230,190'])
# a torre do relógio fica bem de frente para a Rua do Bosque (o T aponta para ela)
building('school', 'clock_tower_1', 0, F, px=int((ST[0] + ST[1] + 1) / 2 * T - 60), light=[(ST[0] + 2) * T, (F - 1) * T, 60, '255,236,190'])
building('post_office', 'building_1', 36, F, light=[40 * T, (F - 1) * T, 50, '255,226,170'])
# delegacia de frente para a rotatória (pé na calçada de cima da rotatória)
building('police_station', 'police_station_small_1', 47, RB[1] - 2, light=[51 * T, (RB[1] - 3) * T, 50, '200,220,255'])
# becos entre as lojas e o fundo: árvores fechando (nada de grama vazia lá em cima)
for tx, foot in [(8.5, 15), (16.5, 15), (35.5, 15), (43.5, 12), (45, 6), (55.5, 11)]:
    tree(tx, foot, d=1 if foot >= 15 else 2)
for tx, foot in [(1.5, 6), (4.5, 5), (7.5, 6), (10, 4), (13, 5), (16, 4), (18.5, 7), (21, 5), (23.5, 7), (26, 5), (36.5, 5),
                 (39.5, 4), (42, 6), (58, 6), (61, 4), (63, 8), (49, 2), (54, 3)]:
    tree(tx, foot)
for tx, foot in [(3, 2), (9, 1.5), (15, 2), (20, 2.5), (25, 2), (38, 1.5), (60.5, 1.5), (46, 2.5)]:
    tree(tx, foot, random.choice(['tree_pine_green_medium', 'tree_oak_green_medium', 'tree_pine_dark_green_big']))

# ================================================================== calçada de cima da avenida
for tx in (4, 15.5, 27, 38.5):
    put('city_props', 'street_lamp_1', tx, F + 2, depth=1, light=LAMP)
for tx in (8.5, 21.5, 34.5):  # árvores nos canteirinhos da calçada
    put('city_props', 'tree_9', tx, F + 2, depth=1)
put('city_props', 'atm_1', 15.5, F, depth=1)
put('city_props', 'hydrant_1', 26, F + 1, depth=1)
put('city_props', 'trashbin_1', 7, F + 1, depth=1)
put('post_office', 'red_mailbox_1_front', 42.5, F + 1, depth=1)
put('camping', 'wood_board_1', 6, F + 1, depth=1, at='classes')  # mini RPG: quadro das classes
put('city_props', 'traffic_light_1', 11.4, F + 2, depth=1)
put('city_props', 'traffic_light_1', 39.4, F + 2, depth=1)

# ================================================================== avenida: carros e ônibus que fazem o retorno na rotatória
FEET = ((AV[1] + 1) * T - 4, (AV[0] + 2) * T - 2)  # faixa de baixo (vai para a direita), faixa de cima (volta)
CENTER = (RC[0] * T, RC[1] * T)
for i, (num, sp) in enumerate([(1, 50), (7, 54), (14, -52), (21, -48), (10, 46)]):
    E.car_turn('vehicles', 'car', num, sp, [60, 380, 230, 520, -200][i], CENTER, 68, FEET)
E.car_turn('vehicles', 'bus', 1, 38, -700, CENTER, 68, FEET)
# tampas de bueiro e grelhas na beira do meio-fio (o asfalto não fica liso e igual)
for tx, ty, n in [(5, AV[0] + 1, 'manhole_1'), (24, AV[1] - 1, 'manhole_3'), (33, AV[0] + 2, 'manhole_1'), (51.5, RB[3] - 1, 'manhole_5')]:
    put('city_props', n, tx, ty + 0.9, depth=0, chao=True)
for tx in (3, 18, 31):
    put('city_props', 'grate_1', tx, AV[1] + 1, depth=0, chao=True, dy=-1)
    put('city_props', 'grate_1', tx + 6, AV[0], depth=0, chao=True, dy=5)

# ================================================================== rotatória: canteiro com chafariz, placas e postes
put('city_props', 'fountain_2', RC[0], RC[1] + 1.2, depth=1)
for fx, fy in [(-1.2, -0.6), (1.2, -0.6), (-1.3, 1.5), (1.3, 1.5)]:
    put('city_props', 'flowers_1' if fy < 0 else 'flowers_3', RC[0] + fx, RC[1] + fy, depth=0, chao=True)
for tx, ty in [(RB[0] - 1, RB[1] - 1), (RB[2] + 2, RB[1] - 1), (RB[0] - 1, RB[3] + 3), (RB[2] + 2, RB[3] + 3)]:
    put('city_props', 'street_lamp_1', tx, ty, depth=1, light=LAMP)
put('city_props', 'traffic_sign_10', RB[0] - 1.5, AV[1] + 3, depth=1)  # "rotatória à frente"
put('city_props', 'traffic_sign_5', RB[0] - 1.5, AV[0] - 0.2, depth=1)

# estrada de terra para a Enseada: balizadores (carro não passa), placa e árvores dos lados
for ty in (TRAIL_E[0] - 0.1, TRAIL_E[1] + 1.1):
    put('city_props', 'pedestrian_barrier_post_1', RB[2] + 3.5, ty, depth=1)
put('city_props', 'pedestrian_barrier_post_1', RB[2] + 3.5, TRAIL_E[0] + 1.1, depth=1)
put('camping', 'sign_6', 61, TRAIL_E[0] - 0.2, depth=1)
for tx, foot in [(60.5, 15), (62.5, 13), (61.5, 18.5), (60, 26), (62.5, 25), (63, 30)]:
    tree(tx, foot)

# ================================================================== Rua do Bosque e estacionamento
put('city_props', 'traffic_light_1', ST[0] - 1.4, SW_S[1] + 1, depth=1)
put('city_props', 'traffic_light_1', ST[1] + 1.6, SW_S[1] + 1, depth=1, flip=True)
for ty in (29, 34):
    put('city_props', 'street_lamp_1', ST[0] - 1.6, ty, depth=1, light=LAMP)
    put('city_props', 'street_lamp_1', ST[1] + 1.6, ty, depth=1, light=LAMP, flip=True)
for ty in (27.5, 32):
    put('city_props', 'parking_meter_1', ST[1] + 1.4, ty, depth=1)
put('city_props', 'hydrant_1', ST[0] - 1.5, 31.5, depth=1)
put('city_props', 'tree_9', ST[1] + 1.8, 30.3, depth=1)
put('city_props', 'manhole_3', (ST[0] + ST[1] + 1) / 2, 30, depth=0, chao=True)
# vagas: carros parados de frente para o corredor do meio
parked = [(LOT[2] - 4, 'car_down_18', 'top'), (LOT[2] - 1, 'car_down_9', 'top'), (LOT[0] + 2, 'car_down_4', 'top'),
          (LOT[0] + 5, 'car_down_12', 'top'), (LOT[2] - 4, 'car_up_23', 'bot')]
for tx, n, row in parked:
    foot = LOT[1] + 3.6 if row == 'top' else LOT[3] + 0.8
    put('vehicles', n, tx, foot, depth=2)
for tx in (LOT[0] - 0.9, LOT[2] + 1.9):
    put('city_props', 'street_lamp_1', tx, LOT[1] + 0.4, depth=1, light=LAMP)
# caminhão de sorvete parado em duas vagas: é a loja de sorvete da praça
put('vehicles', 'ice_cream_truck_1', LOT[0] + 3.6, LOT[3] + 0.8, depth=2, at='loja', light=[0, -24, 60, '255,210,230'])
# fim do asfalto: balizadores e a placa da trilha
for tx in (TRAIL_S[0] - 0.6, TRAIL_S[1] + 1.6):
    put('city_props', 'pedestrian_barrier_post_1', tx, LOT[3] + 1.9, depth=1)
put('camping', 'sign_6', TRAIL_S[1] + 2.6, LOT[3] + 3.2, depth=1)

# ================================================================== a Praça das Flores e as casas: turma2_cidade_praca.py
import turma2_cidade_praca as P  # noqa: E402

P.build(E, put, anim, tree, building, LAMP_PARK)

# ================================================================== gente, bichos e moedas
P.people(E)
# por enquanto a Cidade é o único mapa: a avenida segue para fora (os carros vêm de lá), mas a estrada de terra
# e a trilha estão fechadas com cancela até os próximos mapas ficarem prontos
E.spawn = [12, 26]  # na entrada da praça, de frente para a faixa de pedestre
put('city_props', 'stop_barrier_up_front', W - 1.6, TRAIL_E[1] + 1.6, depth=1)
put('city_props', 'stop_barrier_front', (TRAIL_S[0] + TRAIL_S[1] + 1) / 2, H - 2.6, depth=1)
print('enfeites na grama:', E.scatter(P.DECOR, 0.13, 21, keep=P.keep_decor))
E.save(None, sky='dia')
