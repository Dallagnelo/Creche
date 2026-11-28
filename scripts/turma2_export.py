"""Turma 2.0: grava um lugar pronto (Enseada, Cidade) no formato do editor de mapas.

Os scripts dos lugares (turma2-enseada.py, turma2-cidade.py) anotam aqui cada peça,
animado, chão pintado, água, trânsito, personagem e moeda. No fim, save() escreve o mapa em
src/lib/turma2/defaultMaps.json — o jogo e o editor leem dali (dá para abrir e editar no editor).

"Onde dá para andar" é conferido com o que o script calculou: onde o automático do editor (pé das peças,
água, cerca) der diferente, vira um ajuste manual (block) — assim o mapa anda igualzinho ao original.
"""
import json
import math
import os
from pathlib import Path

root = Path(__file__).resolve().parent.parent
LIB = json.loads((root / 'public/limezu/editor/biblioteca.json').read_text())
PES_FILE = root / 'public/limezu/editor/pes.json'  # scripts/turma2-pes.py
PES = json.loads(PES_FILE.read_text()) if PES_FILE.exists() else {}
OUT = root / 'src/lib/turma2/defaultMaps.json'
T = 16
# terrenos do editor que ninguém atravessa (igual a TERRAINS em src/lib/turma2/autotile.js)
BLOCK_WALK = {'agua', 'piscina', 'cerca_viva', 'cerca', 'parede_madeira', 'parede_creme', 'parede_tijolo', 'parede_cinema'}
ORDER = ['enseada', 'enseada_casa', 'cafe_mare', 'farol', 'cidade', 'mercado', 'sorveteria', 'bosque', 'trailer', 'centro', 'cine_planeta', 'fazenda']  # ordem no menu do jogo


class Map:
    def __init__(self, code, name, w, h, base='grama'):
        self.code, self.name, self.w, self.h, self.base = code, name, w, h, base
        self.terrain = {}
        self.objects, self.anims, self.patrols, self.traffic = [], [], [], []
        self.lights, self.water, self.doors, self.npcs, self.items = [], [], [], [], []
        self.spawn = [0, 0]
        self.dentro = False
        self.n = 0

    def _id(self, p):
        self.n += 1
        return f'{p}{self.n}'

    def paint(self, tid, grid):
        """camada de chão: grid[y][x] verdadeiro = pintado"""
        rows = self.terrain.get(tid) or [['0'] * self.w for _ in range(self.h)]
        for y in range(self.h):
            for x in range(self.w):
                if grid[y][x]:
                    rows[y][x] = '1'
        self.terrain[tid] = rows

    def obj(self, theme, name, x, y, d, flip=False, light=None, chao=False, porta=False, size=None, src='pecas'):
        """peça do pacote; light = [x, y, raio, cor] (posição de verdade no mapa)"""
        r = LIB[src][theme][name]
        if size:
            assert tuple(size) == (r[2], r[3]), (theme, name, size, r)
        o = {'id': self._id('o'), 'src': src, 't': theme, 'n': name, 'x': int(x), 'y': int(y), 'd': int(d)}
        if flip:
            o['f'] = 1
        if chao:
            o['chao'], o['d'] = 1, 0
        if porta:
            o['porta'], o['d'] = 1, 0
        if light:
            o['l'] = [light[2], light[3], round(light[0] - (o['x'] + r[2] / 2), 1), round(light[1] - (o['y'] + r[3] / 2), 1)]
        self.objects.append(o)
        return o

    def anim(self, name, x, y, fw, frames, fps, d, when='', light=None):
        r = LIB['anims'][name]
        a = {'id': self._id('a'), 'n': name, 'x': int(x), 'y': int(y), 'fps': fps, 'd': d, 'w': when or ''}
        if fw != r[3]:
            a['fw'] = fw
        if frames != r[5]:
            a['fr'] = frames
        if light:
            a['l'] = [light[2], light[3], round(light[0] - (a['x'] + fw / 2), 1), round(light[1] - (a['y'] + r[4] / 2), 1)]
        self.anims.append(a)
        return a

    def anim_h(self, name):
        return LIB['anims'][name][4]

    def car(self, theme, name, foot, speed, x0):
        r = LIB['pecas'][theme][name]
        self.traffic.append({'id': self._id('t'), 'src': 'pecas', 't': theme, 'n': name, 'x': int(x0), 'y': int(foot - r[3]), 'speed': speed})

    def car_turn(self, theme, kind, num, speed, x0, center, r, feet):
        """carro que faz o retorno na rotatória (src/components/turma2/game/trafficTurn.js):
        kind = 'car' ou 'bus'; center = meio da rotatória (px); feet = (pé de quem vai para a direita, pé de quem vai para a esquerda)"""
        d, u, e = f'{kind}_right_{num}', f'{kind}_up_{num}', f'{kind}_left_{num}'
        start = d if speed > 0 else e
        foot = feet[0] if speed > 0 else feet[1]
        r0 = LIB['pecas'][theme][start]
        self.traffic.append({'id': self._id('t'), 'src': 'pecas', 't': theme, 'n': start, 'x': int(x0), 'y': int(foot - r0[3]), 'speed': speed,
                             'volta': {'cx': center[0], 'cy': center[1], 'r': r, 'd': d, 'u': u, 'e': e, 'fd': feet[0], 'fe': feet[1]}})

    def boat(self, name, foot, speed, x0, fw=None, frames=None):
        r = LIB['anims'][name]
        c = {'id': self._id('t'), 'a': name, 'x': int(x0), 'y': int(foot - r[4]), 'speed': speed}
        if fw and fw != r[3]:
            c['fw'] = fw
        if frames and frames != r[5]:
            c['fr'] = frames
        self.traffic.append(c)

    def patrol(self, right, left, x0, x1, foot, speed):
        self.patrols.append({'id': self._id('p'), 'r': right, 'l': left, 'x0': int(x0), 'x1': int(x1), 'y': int(foot), 'speed': speed})

    def light(self, x, y, r, c, giro=False):
        l = {'id': self._id('l'), 'x': int(x), 'y': int(y), 'r': r, 'c': c}
        if giro:
            l['giro'] = True
        self.lights.append(l)

    def lake(self, x, y, w, h, kind='lago'):
        self.water.append({'id': self._id('w'), 'x': x, 'y': y, 'w': w, 'h': h, 'kind': kind})

    def door(self, x, y, to, sx, sy):
        self.doors.append({'id': self._id('d'), 'x': x, 'y': y, 'to': to, 'sx': sx, 'sy': sy})

    def grow(self, w, h, dx):
        """sala maior: empurra tudo dx quadradinhos para a direita e aumenta para w x h (o que já tinha fica em cima, no meio).
        A porta e a chegada voltam a ser marcadas depois (embaixo, no meio)."""
        px = dx * T
        for o in self.objects + self.anims:
            o['x'] += px
        for l in self.lights:
            l['x'] += px
        for r in self.water:
            r['x'] += dx
        for n in self.npcs + self.items:
            n['x'] += dx
        rows = {}
        for tid, old in self.terrain.items():
            new = [['0'] * w for _ in range(h)]
            for y in range(self.h):
                for x in range(self.w):
                    new[y][x + dx] = old[y][x]
            rows[tid] = new
        self.terrain = rows
        self.doors = []
        self.w, self.h = w, h

    def walls(self, tid, extra=None):
        """parede de cima (2 quadradinhos) na largura toda, mais as paredes de dentro (extra(x, y) verdadeiro)"""
        self.terrain.pop(tid, None)
        self.paint(tid, [[y < 2 or bool(extra and extra(x, y)) for x in range(self.w)] for y in range(self.h)])

    def piece(self, theme, name, tx, foot, d=1, chao=False, flip=False, src='moveis', at=None):
        """peça de móveis com o meio em tx e o pé na fileira foot (em quadradinhos)"""
        r = LIB[src][theme][name]
        o = self.obj(theme, name, round(tx * T - r[2] / 2), foot * T - r[3], d, chao=chao, flip=flip, src=src)
        if at:
            o['at'] = at
        return o

    def runner(self, x0, x1, foot, cor='laranja'):
        """tapete comprido (2 de altura) de x0 até x1, feito das pontas redondas e do meio do pacote"""
        left, mid, right = {'laranja': ('369', '370', '371'), 'cinza': ('378', '379', '380')}[cor]
        h = LIB['moveis']['bedroom'][mid][3]
        self.obj('bedroom', left, x0 * T + 16 - LIB['moveis']['bedroom'][left][2], foot * T - h, 0, chao=True, src='moveis')
        for x in range(x0 + 1, x1):
            self.obj('bedroom', mid, x * T, foot * T - h, 0, chao=True, src='moveis')
        self.obj('bedroom', right, x1 * T, foot * T - h, 0, chao=True, src='moveis')

    def zone(self, tid, x0, y0, x1, y1):
        """pinta um retângulo de chão (x0..x1, y0..y1, inclusive): cozinha de ladrilho, quarto de carpete"""
        self.paint(tid, [[x0 <= x <= x1 and y0 <= y <= y1 for x in range(self.w)] for y in range(self.h)])

    def windows(self, xs, kind='423'):
        """janelas com cortina na parede de cima (o meio em cada x)"""
        for x in xs:
            self.piece('bedroom', kind, x, 2, d=0)

    def entrance(self, door_x, cor='laranja', plant='16'):
        """porta embaixo no meio: tapete na frente e um vaso de cada lado"""
        self.runner(door_x - 2, door_x + 2, self.h, cor)
        self.piece('living_room', plant, door_x - 3.5, self.h)
        self.piece('living_room', plant, door_x + 4.5, self.h)

    def scatter(self, pieces, density, seed, keep=None):
        """enfeites de chão (tufos, flores, pedrinhas) espalhados na grama vazia: não bloqueiam, ficam por baixo de tudo.
        pieces = [(tema, nome), ...]; density = chance por quadradinho livre; keep(x, y) = onde pode (opcional)."""
        import random as _r
        rnd = _r.Random(seed)
        walk = self.auto_walk()
        painted = [[any(rows[y][x] == '1' for rows in self.terrain.values()) for x in range(self.w)] for y in range(self.h)]
        boxes = []
        for o in self.objects:
            r = LIB[o['src']][o['t']][o['n']]
            boxes.append((o['x'], o['y'], o['x'] + r[2], o['y'] + r[3]))
        for a in self.anims:
            r = LIB['anims'][a['n']]
            boxes.append((a['x'], a['y'], a['x'] + a.get('fw', r[3]), a['y'] + r[4]))
        for w in self.water:
            boxes.append((w['x'] * T - T, w['y'] * T - T, (w['x'] + w['w'] + 1) * T, (w['y'] + w['h'] + 1) * T))
        busy = {(d['x'], d['y']) for d in self.doors} | {(n['x'], n['y']) for n in self.npcs} | {(i['x'], i['y']) for i in self.items} | {tuple(self.spawn)}
        placed = 0
        for y in range(1, self.h - 1):
            for x in range(1, self.w - 1):
                if rnd.random() >= density or walk[y][x] != '.' or painted[y][x] or (x, y) in busy:
                    continue
                if keep and not keep(x, y):
                    continue
                theme, name = rnd.choice(pieces)
                r = LIB['pecas'][theme][name]
                ox = x * T + rnd.randint(0, max(0, T - r[2]))
                oy = y * T + T - r[3]
                if any(not (ox + r[2] <= b[0] or ox >= b[2] or oy + r[3] <= b[1] or oy >= b[3]) for b in boxes):
                    continue
                self.obj(theme, name, ox, oy, 0, chao=True)
                boxes.append((ox, oy, ox + r[2], oy + r[3]))
                placed += 1
        return placed

    # ------------------------------------------------------------------ onde dá para andar (igual a walkGrid em compile.js)
    def auto_walk(self):
        w, h = self.w, self.h
        grid = [['.'] * w for _ in range(h)]
        for tid, rows in self.terrain.items():
            if tid in BLOCK_WALK:
                for y in range(h):
                    for x in range(w):
                        if rows[y][x] == '1':
                            grid[y][x] = '#'
        for r in self.water:
            for y in range(r['y'], r['y'] + r['h']):
                for x in range(r['x'], r['x'] + r['w']):
                    if 0 <= y < h and 0 <= x < w:
                        grid[y][x] = '#'

        def footprint(x, y, ow, oh, rows, segs=None):
            if not rows:
                return
            top = max(y, y + oh - rows * T)
            cols = set()
            if segs:  # só onde a peça encosta no chão (pes.json)
                for a, b in segs:
                    ax, bx = x + a, x + b
                    hit = [tx for tx in range(math.floor(ax / T), math.floor((bx - 1) / T) + 1) if min(bx, (tx + 1) * T) - max(ax, tx * T) >= 6]
                    cols.update(hit or [math.floor((ax + bx) / 2 / T)])
            else:
                cols = {tx for tx in range(math.floor((x + 3) / T), math.floor((x + ow - 4) / T) + 1) if min(x + ow, (tx + 1) * T) - max(x, tx * T) >= 6}
            for ty in range(math.floor(top / T), math.floor((y + oh - 1) / T) + 1):
                if min(y + oh, (ty + 1) * T) - max(top, ty * T) < 6:
                    continue
                for tx in cols:
                    if 0 <= ty < h and 0 <= tx < w:
                        grid[ty][tx] = '#'

        for o in self.objects:
            if o.get('chao') or o.get('porta'):
                continue
            r = LIB[o['src']][o['t']][o['n']]
            segs = PES.get(f"{o['src']}/{o['t']}/{o['n']}")
            if segs and o.get('f'):
                segs = [[r[2] - b, r[2] - a] for a, b in segs]
            footprint(o['x'], o['y'], r[2], r[3], o['d'], segs)
        for a in self.anims:
            r = LIB['anims'][a['n']]
            footprint(a['x'], a['y'], a.get('fw', r[3]), r[4], a['d'])
        for d in self.doors:
            grid[d['y']][d['x']] = '.'
        return grid

    def save(self, walk, sky='dia'):
        """walk: o "onde dá para andar" que o script calculou (lista de textos com . e #)"""
        auto = self.auto_walk()
        if walk is None:  # sem ajustes: vale o automático do editor
            walk = [''.join(r) for r in auto]
        if os.environ.get('T2_WALK_DUMP'):  # só para conferir nos testes
            Path(os.environ['T2_WALK_DUMP'], f'{self.code}.json').write_text(json.dumps(walk))
        block = {}
        for y in range(self.h):
            for x in range(self.w):
                if auto[y][x] != walk[y][x]:
                    block[f'{x},{y}'] = 1 if walk[y][x] == '#' else 0
        for d in self.doors:  # porta sempre livre (o editor faz isso depois dos ajustes)
            block.pop(f"{d['x']},{d['y']}", None)
        data = {
            'v': 1, 'w': self.w, 'h': self.h, 'base': self.base,
            'terrain': {k: ''.join(''.join(r) for r in rows) for k, rows in self.terrain.items()},
            'water': self.water, 'objects': self.objects, 'anims': self.anims, 'patrols': self.patrols,
            'traffic': self.traffic, 'lights': self.lights, 'doors': self.doors, 'npcs': self.npcs,
            'items': self.items, 'block': block, 'spawn': self.spawn, 'sky': sky,
        }
        if self.dentro:
            data['dentro'] = True
        if getattr(self, 'telao', None):  # tela do cinema (px): o vídeo do YouTube aparece em cima dela
            data['telao'] = self.telao
        store = json.loads(OUT.read_text()) if OUT.exists() else {'maps': []}
        maps = [m for m in store['maps'] if m['code'] != self.code and m['code'] in ORDER] + [{'code': self.code, 'name': self.name, 'published': True, 'data': data}]
        maps.sort(key=lambda m: ORDER.index(m['code']) if m['code'] in ORDER else 99)
        store['maps'] = maps
        OUT.write_text(json.dumps(store, ensure_ascii=False, separators=(',', ':')))
        print(f'{self.code}: {len(self.objects)} peças, {len(self.anims)} animados, {len(self.traffic)} no trânsito, '
              f'{len(self.lights)} luzes soltas, {len(block)} ajustes de onde andar')
