"""Cidade das Flores: o traçado (onde fica cada rua, calçada, praça e trilha) e a pintura do chão.

Tudo em quadradinhos (16 px). O traçado foi pensado antes de pôr qualquer peça:
- a avenida chega do Centro na borda oeste com as duas calçadas (iguais às do Centro) e termina na rotatória;
- a calçada dá a volta na rotatória (cantos arredondados) e continua como estrada de terra para a Enseada;
- a Rua do Bosque sai da avenida num T e termina no estacionamento; dali só segue a trilha de terra.
"""

W, H = 64, 50
SW_N = (16, 17)  # calçada de cima da avenida (fileiras)
AV = (18, 22)  # avenida (5 fileiras: faixa de cima, linha do meio, faixa de baixo)
SW_S = (23, 24)  # calçada de baixo
RB = (46, 15, 56, 25)  # asfalto da rotatória (x0, y0, x1, y1)
RC = ((RB[0] + RB[2] + 1) / 2, (RB[1] + RB[3] + 1) / 2)  # meio da rotatória = meio da avenida
RING = (RB[0] - 2, RB[1] - 2, RB[2] + 2, RB[3] + 2)  # calçada em volta da rotatória
ST = (29, 32)  # Rua do Bosque (colunas do asfalto)
LOT = (22, 36, 39, 43)  # estacionamento do bosque (asfalto)
TRAIL_E = (20, 21)  # estrada de terra para a Enseada (fileiras), da rotatória até a borda leste
TRAIL_S = (30, 31)  # trilha para o Bosque (colunas), do estacionamento até a borda sul
PARK = (0, 25, 26, 44)  # Praça das Flores (o canto de baixo à direita é do estacionamento)
PLAZA = (8, 28, 17, 35)  # largo do chafariz, dentro da praça
POND = (2, 37, 8, 41)  # lago dos patos
SAND = (15, 37, 19, 42)  # parquinho (areia)
LANE = (42, 43)  # Vila dos Ipês: rua de pedestre na frente das casas (fileiras)
HOUSES = (43, 53)  # coluna da esquerda de cada casa (villa, 9 de largura)


def _grid(f):
    return [[bool(f(x, y)) for x in range(W)] for y in range(H)]


def _in(r, x, y):
    return r[0] <= x <= r[2] and r[1] <= y <= r[3]


def _corner(r, x, y, k):
    """quadradinho do canto do retângulo r que sai para arredondar (k = tamanho do degrau)"""
    dx = min(x - r[0], r[2] - x)
    dy = min(y - r[1], r[3] - y)
    return dx + dy < k


def is_asphalt(x, y):
    if AV[0] <= y <= AV[1] and x <= RB[0]:
        return True
    if _in(RB, x, y):
        return not _corner(RB, x, y, 1)  # rotatória com os cantos arredondados
    if ST[0] <= x <= ST[1] and AV[1] < y < LOT[1]:
        return True
    return _in(LOT, x, y) and not _corner(LOT, x, y, 1)


def is_sidewalk(x, y):
    if is_asphalt(x, y):
        return False
    if y in SW_N + SW_S and x <= RING[0] + 1:
        return True
    if _in(RING, x, y):
        return not _corner(RING, x, y, 2)
    if ST[0] - 2 <= x <= ST[1] + 2 and AV[1] < y < LOT[1]:  # calçadas da Rua do Bosque
        return True
    lot = (LOT[0] - 2, LOT[1] - 2, LOT[2] + 2, LOT[3] + 1)
    return _in(lot, x, y) and not _corner(lot, x, y, 2)


def is_park_path(x, y):
    if not (_in(PARK, x, y) and not is_sidewalk(x, y) and not is_asphalt(x, y)):
        return False
    if 12 <= x <= 13 and PARK[1] <= y <= SAND[3]:  # caminho que vem da faixa de pedestre e desce até o parquinho
        return True
    if 31 <= y <= 32 and 1 <= x <= PARK[2]:  # caminho leste-oeste, até a calçada da Rua do Bosque
        return True
    if _in(PLAZA, x, y) and not _corner(PLAZA, x, y, 2):
        return True
    if y == 36 and 3 <= x <= 19:  # beira do lago e entrada do parquinho
        return True
    return 3 <= x <= 4 and 33 <= y <= 35


def paint_ground(E):
    E.paint('asfalto', _grid(is_asphalt))
    E.paint('calcada', _grid(is_sidewalk))
    # linha tracejada no meio da avenida (some nas faixas de pedestre e na boca da Rua do Bosque)
    mid = (AV[0] + AV[1]) // 2
    gaps = [(11, 14), (ST[0] - 1, ST[1] + 1), (39, 42)]
    E.paint('faixa', _grid(lambda x, y: y == mid and x < RB[0] - 1 and x % 4 < 2 and not any(a <= x <= b for a, b in gaps)))
    # vagas do estacionamento: linhas a cada 3 colunas, em cima e embaixo (o corredor do meio fica livre)
    lines = [LOT[0] + 0, LOT[0] + 3, LOT[0] + 6, LOT[2] - 6, LOT[2] - 3, LOT[2]]
    E.paint('vaga', _grid(lambda x, y: x in lines and (LOT[1] <= y <= LOT[1] + 2 or LOT[3] - 2 <= y <= LOT[3]) and not _corner(LOT, x, y, 1)))
    # trilhas de terra: para a Enseada (leste) e para o Bosque (sul)
    E.paint('trilha', _grid(lambda x, y: (TRAIL_E[0] <= y <= TRAIL_E[1] and x > RING[2] - 1) or (TRAIL_S[0] <= x <= TRAIL_S[1] and y > LOT[3])))
    # praça: caminhos de calçada creme, largo do chafariz, canteiros e o parquinho de areia
    E.paint('calcada2', _grid(is_park_path))
    E.paint('calcada2', _grid(lambda x, y: y in LANE and LOT[2] + 2 <= x <= W - 2))  # Vila dos Ipês (termina num cantinho com banco)
    E.paint('calcada2', _grid(lambda x, y: y == LANE[0] - 1 and any(h + 4 <= x <= h + 5 for h in HOUSES)))  # caminho até a porta
    E.paint('canteiro', _grid(lambda x, y: (PLAZA[0] - 3 <= x <= PLAZA[0] - 1 or PLAZA[2] + 1 <= x <= PLAZA[2] + 3) and 27 <= y <= 29))
    # canteiro redondo no meio da rotatória (os carros dão a volta nele)
    isle = (int(RC[0]) - 2, int(RC[1]) - 2, int(RC[0]) + 1, int(RC[1]) + 1)
    E.paint('canteiro', _grid(lambda x, y: _in(isle, x, y)))
    E.paint('areia', _grid(lambda x, y: _in(SAND, x, y) and not _corner(SAND, x, y, 1)))
    E.lake(POND[0], POND[1], POND[2] - POND[0] + 1, POND[3] - POND[1] + 1, kind='lago')
