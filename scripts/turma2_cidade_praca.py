"""Cidade das Flores: a Praça das Flores (embaixo à esquerda), a Vila dos Ipês (casas, embaixo à direita),
o bosque que fecha o mapa embaixo e as pessoas e bichos. O traçado vem de turma2_cidade_mapa.py."""
import random

from turma2_cidade_mapa import (H, SW_S, LOT, TRAIL_S, PLAZA, POND, SAND, LANE, HOUSES, RING)

DECOR = [('fazenda_construcoes', f'grass_tufts_flowers_{i}') for i in range(1, 12)] + [
    ('graveyard', n) for n in ('grass_tufts', 'grass_tufts', 'group_four_leaf_clover_1', 'group_leaf_clover_1', 'pebbles_1', 'blue_flowers', 'multicolor_flowers')]


def keep_decor(x, y):
    return y > 12  # lá em cima é bosque fechado


def build(E, put, anim, tree, building, LAMP_PARK):
    rnd = random.Random(5)
    S = SW_S[1] + 1  # pé das coisas na calçada de baixo da avenida
    # ---------------------------------------------------------------- calçada de baixo da avenida
    put('vehicles', 'bus_stop_1', 6, S, depth=1)  # ponto de ônibus (o Léo espera ali)
    put('vehicles', 'bus_stop_sign_1', 9.2, S, depth=1)
    put('city_props', 'phone_booth_1', 23, S, depth=1)
    for tx in (15.5, 25, 37, 43):
        put('city_props', 'street_lamp_1', tx, S, depth=1, light=[0, -42, 72, '255,226,160'], flip=True)
    put('city_props', 'traffic_light_1', 11.4, S, depth=1, flip=True)
    put('city_props', 'traffic_light_1', 41.6, S, depth=1, flip=True)
    put('city_props', 'trashbin_1', 2.5, S - 0.9, depth=1)
    put('city_props', 'bench_2', 35.5, S - 0.1, depth=1)
    put('city_props', 'tree_9', 19, S, depth=1)

    # ---------------------------------------------------------------- Praça das Flores
    cx, cy = (PLAZA[0] + PLAZA[2] + 1) / 2, (PLAZA[1] + PLAZA[3] + 1) / 2
    anim('garden_fountain_6', cx, cy + 1.6, d=2, fps=6)  # chafariz no meio do largo
    for tx, foot in [(cx - 3, PLAZA[1] + 1.2), (cx + 3, PLAZA[1] + 1.2)]:
        put('garden', 'big_bench_horizontal', tx, foot, depth=1)
    for tx in (PLAZA[0] + 1.5, PLAZA[2] - 0.5):
        put('city_props', 'street_lamp_5', tx, PLAZA[1] + 2.2, depth=1, light=LAMP_PARK)
        put('city_props', 'street_lamp_5', tx, PLAZA[3] + 0.2, depth=1, light=LAMP_PARK)
    anim('subway_busker_1', cx + 3.2, PLAZA[3] + 0.6, d=1, fps=8)  # músico de rua
    anim('pigeon', cx - 2.5, cy + 2.5, fps=6)
    anim('pigeon_2', cx + 1.8, PLAZA[1] + 2.5, fps=5)
    anim('pigeon', 20, 33.2, fps=7)
    # canteiros de flores dos dois lados do largo
    for x0 in (PLAZA[0] - 3, PLAZA[2] + 1):
        for i, fx in enumerate((0.5, 1.5, 2.5)):
            put('garden', ['big_red_flower', 'big_yellow_flower', 'big_pink_flower', 'big_white_flower'][(i + x0) % 4], x0 + fx, 28.9, depth=1)
        put('city_props', 'flower_bush_1', x0 + 1.5, 29.95, depth=0, chao=True)
    # quiosques e carrinhos (lojas e cozinha)
    put('vehicles', 'hot_dog_cart_1', 22.6, 30.4, depth=2, light=[0, -20, 54, '255,190,120'])
    put('vehicles', 'fruit_flowers_cart_1', 3.6, 30.2, depth=2, light=[0, -20, 44, '255,220,200'])  # carrinho de flores (loja)
    put('city_props', 'candies_cart_1', 8.6, 27.2, depth=1)
    put('city_props', 'drinking_fountain_1', 14.6, 26.6, depth=1)
    # cerquinha viva na beira da calçada (deixa a entrada do caminho livre)
    for tx in (1, 3, 5, 7, 9.5, 16.5, 18.5, 25):
        put('garden', rnd.choice(['bush_18', 'bush_19', 'bush_20', 'bush_21']), tx + 0.5, 26, depth=1)
    # lago dos patos: banco, poste e plantas na beira
    put('garden', 'big_bench_horizontal', 6.5, POND[1] - 0.2, depth=1)
    put('city_props', 'street_lamp_5', 9.6, POND[1] + 1, depth=1, light=LAMP_PARK)
    for tx, ty in [(1.2, POND[1] + 1), (1.2, POND[3] + 0.6), (9.4, POND[3] + 1.2), (4, POND[3] + 2)]:
        put('garden', rnd.choice(['bush_8', 'bush_9', 'bush_12']), tx, ty, depth=1)
    # parquinho: balanço, gangorras de mola e caixa de areia
    anim('park_swing_1', SAND[0] + 2.5, SAND[1] + 2, d=1, fps=6)
    anim('spring_swing_1', SAND[0] + 1, SAND[3] - 0.5, d=1, fps=6)
    anim('spring_swing_2', SAND[2] - 0.5, SAND[3] - 0.5, d=1, fps=5)
    put('villas', 'villa_yard_toy_sand_box_1', SAND[2] - 0.2, SAND[1] + 4, depth=0, chao=True)
    put('garden', 'big_bench_vertical', SAND[0] - 1.6, SAND[1] + 3.6, depth=1)
    # árvores da praça (sombra nos cantos, longe dos caminhos)
    for tx, foot, k in [(2, 29, 'tree_oak_green_big'), (25, 30.2, 'tree_birch_green_big'), (24.5, 35, 'tree_oak_green_medium'),
                        (6.5, 35.2, 'tree_birch_green_medium'), (10.5, 41.5, 'tree_oak_green_big'), (20.5, 39.5, 'tree_pine_green_medium'),
                        (1.5, 43.5, 'tree_pine_green_big'), (14.5, 44.4, 'tree_oak_green_medium')]:
        tree(tx, foot, k)

    # ---------------------------------------------------------------- Vila dos Ipês: duas casas de frente para a rua de pedestre
    for i, (x0, n) in enumerate(zip(HOUSES, ('villa_1', 'villa_5'))):
        building('villas', n, x0, LANE[0] - 1)
        put('post_office', 'red_mailbox_1_front', x0 + 7.5, LANE[0] + 0.2, depth=1)
        put('city_props', 'street_lamp_5', x0 + 2, LANE[1] + 1.1, depth=1, light=LAMP_PARK)
    put('garden', 'flowers_bench_horizontal', 61.5, LANE[1] + 1, depth=1)  # fim da rua de pedestre: um cantinho com banco
    put('villas', 'villa_yard_flowers_10', 62.5, LANE[0] + 0.4, depth=0)
    # quintal de trás (entre a Rua do Bosque e as casas): varal, cesta de basquete, gangorra e árvores
    anim('clothes_hanging_1', 38, 28.4, d=1, fps=4)
    put('villas', 'villa_yard_basketball_net_1', 36.5, 33, depth=1)
    put('villas', 'villa_yard_toy_rocking_1', 39.5, 32.4, depth=1)
    put('villas', 'villa_yard_flowers_4', 40.3, 27.5, depth=0)
    for tx, foot, k in [(36, 27.5, 'tree_oak_green_medium'), (41.2, 30.5, None), (62.5, 31, None), (61.8, 36.5, 'tree_pine_green_big'),
                        (52.5, 30.5, 'tree_birch_green_medium')]:
        tree(tx, foot, k)

    # ---------------------------------------------------------------- bosque embaixo (fecha o mapa; a trilha passa no meio)
    for tx in range(0, 64, 3):
        if TRAIL_S[0] - 2 <= tx <= TRAIL_S[1] + 1 or LOT[0] - 3 <= tx <= LOT[2] + 2 and tx not in (19, 40):
            continue
        tree(tx + 0.5 + rnd.random(), (47 if tx < LOT[0] else 49) + rnd.random() * 0.6)
    for tx in range(1, 64, 3):
        if TRAIL_S[0] - 2 <= tx <= TRAIL_S[1] + 1:
            continue
        tree(tx + 0.5, H + 1.4, rnd.choice(['tree_oak_green_small', 'tree_pine_green_small', 'tree_pine_green_medium']))
    for tx in (LOT[0] + 1, LOT[0] + 5, LOT[2] - 4, LOT[2]):
        tree(tx, H - 0.2, rnd.choice(['tree_oak_green_medium', 'tree_pine_green_medium']))
    for tx in (TRAIL_S[0] - 3.5, TRAIL_S[1] + 4.5):  # a trilha entra no bosque entre duas árvores grandes
        tree(tx, H - 0.8, 'tree_oak_green_big')


def people(E):
    E.npcs = [
        {'id': 'n1', 'x': 13, 'y': 17, 'c': {'corpo': 'body_03', 'olhos': 'eyes_01', 'cabelo': 'hairstyle_04_02', 'roupa': 'outfit_30_02'},
         'nome': 'Guarda Rita', 'fala': 'Atravesse na faixa! Os carros param quando você está na frente, mas buzinam.',
         'falaAmigo': 'Cidade segura é cidade com gente boa como você.', 'gosta': ['cafe', 'pao'], 'odeia': ['lixo'], 'modo': 'parado', 'dir': 'down',
         'rotina': [[7, 13, 17], [12, 40, 24], [18, 50, RING[1], 1]]},
        {'id': 'n2', 'x': 20, 'y': 32, 'c': {'corpo': 'body_02', 'olhos': 'eyes_04', 'cabelo': 'hairstyle_22_01', 'roupa': 'outfit_08_03'},
         'nome': 'Duda', 'fala': 'O sorvete do quiosque é o melhor da cidade. Já experimentou?',
         'falaAmigo': 'Bora dar uma volta na praça? Te mostro onde os patos se escondem.', 'gosta': ['morango', 'melancia'], 'odeia': ['nabo'],
         'modo': 'passeia', 'raio': 4, 'rotina': [[8, 20, 32], [13, 19, 17], [16, 13, 38], [20, 47, LANE[0] - 1, 1]]},
        {'id': 'n3', 'x': 10, 'y': PLAZA[1], 'c': {'corpo': 'body_09', 'olhos': 'eyes_03', 'cabelo': 'hairstyle_01_06', 'roupa': 'outfit_03_05'},
         'nome': 'Vó Lurdes', 'fala': 'Sento aqui todo dia para ver o chafariz. Me traz um pão quentinho?',
         'falaAmigo': 'Você me lembra o meu neto. Sempre tão educado!', 'gosta': ['pao', 'sopa', 'croissant'], 'odeia': ['gosma'], 'modo': 'senta', 'dir': 'down'},
        {'id': 'n4', 'x': 21, 'y': 31, 'c': {'corpo': 'body_05', 'olhos': 'eyes_02', 'cabelo': 'hairstyle_10_03', 'roupa': 'outfit_25_02'},
         'nome': 'Seu Zé', 'fala': 'Cachorro-quente saindo! Se quiser, usa a minha chapa para cozinhar.',
         'falaAmigo': 'Pra você é por conta da casa, freguês!', 'gosta': ['milho', 'tomate', 'queijo'], 'odeia': ['salada'], 'modo': 'parado', 'dir': 'left'},
        {'id': 'n5', 'x': 40, 'y': 17, 'c': {'corpo': 'body_07', 'olhos': 'eyes_05', 'cabelo': 'hairstyle_16_04', 'roupa': 'outfit_19_01'},
         'nome': 'Carteira Ana', 'fala': 'O correio tem entregas para fazer. Pega uma ali na porta! As casas da Vila dos Ipês sempre recebem cartas.',
         'falaAmigo': 'Você é o entregador mais rápido da cidade!', 'gosta': ['cafe', 'laranja'], 'odeia': ['lixo'], 'modo': 'passeia', 'raio': 3},
        {'id': 'n6', 'x': 6, 'y': SW_S[0], 'c': {'corpo': 'body_04', 'olhos': 'eyes_06', 'cabelo': 'hairstyle_27_02', 'roupa': 'outfit_11_04'},
         'nome': 'Léo', 'fala': 'Esperando o ônibus... A estrada de terra depois da rotatória vai dar na praia, mas está fechada por enquanto.',
         'falaAmigo': 'Um dia a gente pega esse ônibus junto até o Centro!', 'gosta': ['tucunare', 'banana'], 'odeia': ['rabanete'], 'modo': 'celular', 'dir': 'down'},
        {'id': 'n7', 'x': 36, 'y': LANE[0], 'c': {'corpo': 'body_06', 'olhos': 'eyes_07', 'cabelo': 'hairstyle_05_01', 'roupa': 'outfit_14_02'},
         'nome': 'Dona Ivone', 'fala': 'Moro aqui na Vila dos Ipês faz trinta anos. O estacionamento é o fim da rua: a trilha do bosque começa ali, mas a cancela ainda está fechada.',
         'falaAmigo': 'Plantei um ipê para cada neto. Um dia planto um para você!', 'gosta': ['laranja', 'morango'], 'odeia': ['lixo'],
         'modo': 'passeia', 'raio': 3, 'rotina': [[7, 47, LANE[0]], [11, 10, 36], [15, 47, LANE[0]], [19, 47, LANE[0] - 1, 1]]},
    ]
    bichos = [('duck_green_head', 5, POND[3] + 1), ('duckling_yellow', 7, POND[3] + 1), ('duck_brown', POND[2] + 2, POND[1]),
              ('duckling_brown', POND[2] + 2, POND[1] + 1)]
    for i, (b, x, y) in enumerate(bichos):
        E.npcs.append({'id': f'b{i}', 'x': x, 'y': y, 'bicho': b, 'modo': 'passeia', 'raio': 2})
    E.items = [
        {'id': 'i1', 'tipo': 'moeda', 'x': 13, 'y': 35, 'valor': 5},
        {'id': 'i2', 'tipo': 'moeda', 'x': 62, 'y': LANE[1], 'valor': 6},
        {'id': 'i3', 'tipo': 'moeda', 'x': 59, 'y': RING[3], 'valor': 4},
    ]
