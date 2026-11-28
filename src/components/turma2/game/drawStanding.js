import { fruitReady, growth, CROPS } from '../../../lib/turma2/economy'
import { TOOL_ANIMS, drawWithTool, skinOf } from '../../../lib/turma2/toolAnim'
import { drawChar } from '../../../lib/turma2/character'
import { weaponGlow } from '../../../lib/turma2/rpg'
import { T, DIRS, n7pose } from './gameHelpers'
import { moveTurningCar } from './trafficTurn'

// O que fica de pé no mapa (peças, gente, bichos, carros, plantas, porteiras): monta a lista, ordena de cima
// para baixo (quem está mais embaixo fica na frente) e desenha. place(fy) prepara o ctx para a linha do pé:
// na visão normal é sempre o mesmo; no 2.5D cada coisa fica do tamanho da distância.

/** carros e barcos andam; o carro para se você estiver logo na frente dele.
 * Carro com "volta" (rotatória) faz o retorno em vez de atravessar o mapa (trafficTurn.js). */
export function moveVehicles({ cars, boats, room, me, dt }) {
  const meFoot = me.py
  const meX = me.px
  // mesma faixa: mesmo pé (carro comum) ou mesmo sentido fora da curva (carro de retorno)
  const sameLane = (a, b) => (a.volta && b.volta ? a.arc == null && b.arc == null && Math.sign(a.speed) === Math.sign(b.speed) : a.fy === b.fy)
  for (const car of cars) {
    if (car.volta && car.arc != null) {
      moveTurningCar(car, room, dt)
      car.honk = Math.max(0, car.honk - dt)
      continue
    }
    const spr = room.sprites[car.name]
    const ahead = car.speed > 0 ? meX - (car.x + spr[2]) : car.x - meX
    const blocked = Math.abs(meFoot - car.fy) < 14 && ahead > -6 && ahead < 26
    if (blocked) car.honk = 1.2
    // fila: não encosta no carro da frente (mesma faixa)
    const queued = cars.some((other) => {
      if (other === car || !sameLane(other, car)) return false
      const ow = room.sprites[other.name][2]
      const gap = car.speed > 0 ? other.x - (car.x + spr[2]) : car.x - (other.x + ow)
      return gap > -spr[2] / 2 && gap < 10
    })
    if (!blocked && !queued) car.x += car.speed * dt
    car.honk = Math.max(0, car.honk - dt)
    if (car.volta) {
      moveTurningCar(car, room, dt)
      continue
    }
    const span = room.w + 240
    if (car.x > room.w + 120) car.x -= span
    if (car.x < -120 - spr[2]) car.x += span
  }
  for (const boat of boats) {
    boat.x += boat.speed * dt
    if (boat.x > room.w + 60) boat.x = -boat.fw - 60
    if (boat.x < -boat.fw - 60) boat.x = room.w + 60
  }
}

/** uma peça solta do mapa (árvore, casa, banco...); o[8] = peça "no chão" (deque, tapete) */
export function drawObject(ctx, it, { atl, objs, saveRef, room, today, me }) {
  const [x, y, w, h, sx0, sy0, key, flip, , alt, oid] = it
  // árvore frutífera que você já colheu: desenho sem fruta até dar de novo
  const bare = alt && !fruitReady(saveRef.current, room.code, oid, today)
  const sx = bare ? alt[0] : sx0
  const sy = bare ? alt[1] : sy0
  const img = key ? atl.get(key) : objs
  if (!img) return
  // passou atrás de uma peça alta (copa de árvore, telhado): ela fica meio transparente para você se ver
  const behind = h >= 40 && me.py < y + h - 2 && me.py > y + 8 && me.px > x + 2 && me.px < x + w - 2
  if (behind) ctx.globalAlpha = 0.5
  if (flip) {
    ctx.save()
    ctx.translate(x + w, y)
    ctx.scale(-1, 1)
    ctx.drawImage(img, sx, sy, w, h, 0, 0, w, h)
    ctx.restore()
  } else ctx.drawImage(img, sx, sy, w, h, x, y, w, h)
  if (behind) ctx.globalAlpha = 1
}

/** a lista de quem fica de pé, já ordenada; flat = deixa de fora as peças "no chão" (o 2.5D desenha no chão) */
export function standingList(d, flat) {
  const { room, isNight, ghostAway, patrols, me, cars, boats, npcs, crops, peers, items, gateAnim, gatePairs, gateOpen, fenceImg, dt } = d
  const list = []
  // o[8]: peça "no chão" (deque, tapete): fica sempre por baixo de quem passa
  for (const o of room.objects) if (!(flat && o[8])) list.push([o[8] ? o[1] : o[1] + o[3], 0, o])
  for (const a of room.anims ?? []) {
    if (a[8] === 'n' && (!isNight || ghostAway(a[11]))) continue // fantasmas: só à noite (e somem um tempo depois de enfrentados)
    if (a[8] === 'd' && isNight) continue // corvos: só de dia
    list.push([a[1] + a[4], 1, a])
  }
  for (const p of patrols) list.push([p.fy, 5, p])
  for (const door of room.doorSprites ?? []) {
    // a porta abre quando você chega perto
    if (Math.abs(me.fx - door.near[0]) <= 1.5 && Math.abs(me.fy - door.near[1]) <= 1.5) list.push([door.y + door.h + 0.1, 6, door])
  }
  for (const car of cars) list.push([car.fy, 2, car])
  for (const boat of boats) list.push([boat.fy, 3, boat])
  for (const n of npcs) if (n.img && !n.hidden) list.push([(n.fy + 1) * T, 7, n])
  for (const c of crops) list.push([(c[1] + 1) * T - 1, 9, c])
  for (const p of peers.values()) if (p.img && p.px !== null) list.push([p.py, 10, p])
  for (const it of items) list.push([(it.y + 1) * T - 0.5, 8, it])
  // porteira fechada (abre quando você está do lado)
  if (gateAnim) {
    // abre quando você, outro jogador ou um morador está do lado; fecha devagar quando todos saem
    const nearGate = (gx, gy, x, y) => x >= gx - 1 && x <= gx + 2 && Math.abs(y - gy) <= 1
    for (const [gx, gy] of gatePairs) {
      const k = `${gx},${gy}`
      let near = nearGate(gx, gy, me.x, me.y)
      if (!near) for (const pp of peers.values()) if (pp.px !== null && nearGate(gx, gy, Math.floor(pp.px / T), Math.floor((pp.py - 1) / T))) near = true
      if (!near) for (const n of npcs) if (!n.bicho && !n.hidden && nearGate(gx, gy, Math.round(n.fx), Math.round(n.fy))) near = true
      const v = Math.max(0, Math.min(1, (gateOpen.get(k) ?? 0) + (near ? dt : -dt) / 0.35))
      gateOpen.set(k, v)
      list.push([(gy + 1) * T - 1, 12, [gx, gy, v]])
    }
  } else if (fenceImg) for (const g of room.gates ?? []) if (!(Math.abs(g[0] - me.x) <= 1 && Math.abs(g[1] - me.y) <= 1)) list.push([(g[1] + 1) * T - 1, 11, g])
  list.push([me.py + 0.5, 4, null])
  list.sort((p, q) => p[0] - q[0])
  return list
}

export function drawStanding(ctx, place, list, d) {
  const { time, room, atl, objs, sheets, saveRef, today, me, coin, libRef, clock, sprinklerImg, cropsAtlas, skillsRef, cropImg, TOOL_TIME, drawTool, gateAnim, fenceImg, swing, jobRef, fishT, swingTool, useT, reel, heldTool, hero, walking, charRef } = d
  for (const [fy, kind, it] of list) {
    place(fy)
    if (kind === 0) {
      drawObject(ctx, it, d)
    } else if (kind === 1) {
      const [x, y, file, fw, fh, frames, fps, , , ax = 0, ay = 0] = it
      const img = sheets.get(file)
      if (img) ctx.drawImage(img, ax + (Math.floor(time * fps + x * 0.37) % frames) * fw, ay, fw, fh, x, y, fw, fh)
    } else if (kind === 2) {
      const [sx, sy, w, h, key] = room.sprites[it.name]
      const img = key ? atl.get(key) : objs
      if (img) ctx.drawImage(img, sx, sy, w, h, Math.round(it.x), Math.round(it.fy - h), w, h)
      if (it.honk > 0) {
        ctx.font = 'bold 8px sans-serif'
        ctx.textAlign = 'center'
        const bx = Math.round(it.x + w / 2)
        ctx.fillStyle = '#fffaf0'
        ctx.fillRect(bx - 18, it.fy - h - 14, 36, 11)
        ctx.fillStyle = '#060b14'
        ctx.fillText('bi-bi!', bx, it.fy - h - 5)
      }
    } else if (kind === 5) {
      const img = sheets.get(it.dirR ? it.right : it.left)
      const fx = (Math.floor(time * 8) % it.frames) * it.fw
      // mesma folha para os dois lados: espelha quando volta
      const mirror = !it.dirR && it.right === it.left && it.rx === it.lx && it.ry === it.ly
      if (img && mirror) {
        ctx.save()
        ctx.translate(Math.round(it.x) + it.fw, it.fy - it.fh)
        ctx.scale(-1, 1)
        ctx.drawImage(img, it.lx + fx, it.ly, it.fw, it.fh, 0, 0, it.fw, it.fh)
        ctx.restore()
      } else if (img) ctx.drawImage(img, (it.dirR ? it.rx : it.lx) + fx, it.dirR ? it.ry : it.ly, it.fw, it.fh, Math.round(it.x), it.fy - it.fh, it.fw, it.fh)
    } else if (kind === 6) {
      const img = it.key ? atl.get(it.key) : objs
      if (img) ctx.drawImage(img, it.sx, it.sy, it.w, it.h, it.x, it.y, it.w, it.h)
    } else if (kind === 3) {
      const img = sheets.get(it.file)
      if (img) ctx.drawImage(img, it.ax + (Math.floor(time * 8) % it.frames) * it.fw, it.ay, it.fw, it.fh, Math.round(it.x), it.fy - it.fh, it.fw, it.fh)
    } else if (kind === 8) {
      // item: flutua devagar e brilha
      const bob = Math.round(Math.sin(time * 3 + it.x) * 1.5)
      const cx = it.x * T + T / 2
      const foot = (it.y + 1) * T - 2
      ctx.fillStyle = 'rgba(0,0,0,0.22)'
      ctx.fillRect(cx - 4, foot - 1, 8, 2)
      if (it.tipo === 'moeda') {
        if (coin) ctx.drawImage(coin, Math.round(cx - 7), foot - 14 + bob, 15, 13)
      } else {
        const img = atl.get(it.key)
        if (img) {
          const [sx, sy, w, h] = it.rect
          const sc = Math.min(1, 16 / Math.max(w, h)) // item grande vira miniatura no chão
          ctx.drawImage(img, sx, sy, w, h, Math.round(cx - (w * sc) / 2), Math.round(foot - h * sc + bob - 1), Math.round(w * sc), Math.round(h * sc))
        }
      }
      if (Math.floor(time * 2 + it.x * 0.7) % 3 === 0) {
        ctx.fillStyle = '#fffbe0'
        const sp = (time * 4 + it.y) % 6
        ctx.fillRect(Math.round(cx + 4 - sp / 2), foot - 14 + Math.round(sp), 1, 3)
        ctx.fillRect(Math.round(cx + 3 - sp / 2), foot - 13 + Math.round(sp), 3, 1)
      }
    } else if (kind === 9) {
      // planta: quadro da folha de crescimento (0 a 5 crescendo, 6 = pronta)
      const [px, py, plot, since, isSprinkler] = it
      if (isSprinkler) {
        // irrigador: parado; de manhã (6:00 às 6:40) gira jogando água
        const lib = libRef.current
        const r = lib?.pecas?.fazenda_construcoes?.sprinkler
        const an = lib?.anims?.fz_sprinkler
        const morning = clock.hour === 6 && clock.min < 40
        if (morning && an && sprinklerImg) {
          const f = Math.floor(time * 10) % an[5]
          ctx.drawImage(sprinklerImg, an[1] + f * an[3], an[2], an[3], an[4], px * T + T / 2 - an[3] / 2, py * T + T / 2 - an[4] / 2, an[3], an[4])
        } else if (r && cropsAtlas) ctx.drawImage(cropsAtlas, r[0], r[1], r[2], r[3], px * T, py * T, r[2], r[3])
        continue
      }
      const g = growth(saveRef.current, skillsRef.current, plot, today, since)
      const r = libRef.current?.pecas?.fazenda_crescimento?.[CROPS[plot.planta]?.folha]
      const img = r && cropImg
      if (img) {
        const f = g >= 1 ? 6 : Math.min(5, Math.floor(g * 6))
        ctx.drawImage(img, r[0] + f * 16, r[1], 16, r[3], px * T, (py + 1) * T - r[3] - 2, 16, r[3])
      }
      if (g >= 1 && Math.floor(time * 2 + px) % 3 === 0) {
        ctx.fillStyle = '#fffbe0'
        ctx.fillRect(px * T + 12, (py + 1) * T - r[3] + 2, 1, 3)
        ctx.fillRect(px * T + 11, (py + 1) * T - r[3] + 3, 3, 1)
      }
    } else if (kind === 10) {
      // outra pessoa no mapa (multiplayer): mesmo boneco 16x32 e o nome em cima
      const frame = DIRS[it.dir] * 6 + (Math.floor(it.anim) % 6)
      const puse = it.fz === 'pesca' ? { id: 'vara', t: it.fishT } : it.swing && TOOL_ANIMS[it.tool] && !it.mv ? { id: it.tool, t: it.useT, recolhe: it.reel } : null
      const fancy = drawWithTool(ctx, it.img, { dir: it.dir, walking: !!it.mv, frame: Math.floor(it.anim), held: it.fz, use: puse, skin: skinOf(it.char) }, it.px - 8, it.py - 30)
      const ptool = fancy ? null : it.swing ? it.tool : null
      const pk = it.swing ? 1 - it.swing / TOOL_TIME : 0.5
      if (ptool && it.dir === 'up') drawTool(it.px, it.py, it.dir, ptool, pk)
      if (!fancy) ctx.drawImage(it.img, frame * T, it.mv ? 32 : 0, T, 32, Math.round(it.px - 8), Math.round(it.py - 30), T, 32)
      if (ptool && it.dir !== 'up') drawTool(it.px, it.py, it.dir, ptool, pk)
      ctx.font = 'bold 6px sans-serif'
      ctx.textAlign = 'center'
      const w = Math.min(70, ctx.measureText(it.nome).width + 6)
      ctx.fillStyle = 'rgba(20, 14, 10, 0.7)'
      ctx.fillRect(Math.round(it.px - w / 2), Math.round(it.py - 40), w, 8)
      ctx.fillStyle = '#fff3d6'
      ctx.fillText(it.nome, Math.round(it.px), Math.round(it.py - 34))
    } else if (kind === 12) {
      // quadros 0 (fechada) até a metade (aberta); a 2ª metade da folha é o fechar
      const open = Math.round(it[2] * (Math.floor(gateAnim.frames / 2) - 1))
      ctx.drawImage(gateAnim.img, gateAnim.sx + open * gateAnim.fw, gateAnim.sy, gateAnim.fw, gateAnim.fh, it[0] * T, (it[1] + 1) * T - gateAnim.fh, gateAnim.fw, gateAnim.fh)
    } else if (kind === 11) {
      ctx.drawImage(fenceImg, it[2], it[3], T, T, it[0] * T, it[1] * T, T, T)
    } else if (kind === 7 && it.bicho) {
      // bicho: linha 1 = parado (respirando), linha 2 = andando; 4 direções x 6 quadros
      const row = it.next ? 2 : 1
      const col = DIRS[it.dir] * 6 + (Math.floor(time * (it.next ? 8 : 4) + it.hx) % 6)
      ctx.drawImage(it.img, col * it.fw, row * it.fh, it.fw, it.fh, Math.round(it.fx * T + T / 2 - it.fw / 2), Math.round((it.fy + 1) * T - it.fh + Math.round(it.fh / 8)), it.fw, it.fh)
    } else if (kind === 7) {
      const pose = n7pose(it)
      drawChar(ctx, it.img, pose, pose === 'senta' && it.dir !== 'left' ? 'right' : it.dir, time + it.hx * 0.37, it.fx * T, it.fy * T - T)
    } else {
      // boneco: 16x32, o pé no fundo do quadradinho
      const frame = DIRS[me.dir] * 6 + (Math.floor(me.anim) % 6)
      const k = swing > 0 ? 1 - swing / TOOL_TIME : 0
      const fishing = jobRef.current?.tipo === 'pesca'
      // ferramenta com animação do pacote (enxada, regador, vara, colher): segurando ou usando
      const myUse = fishing ? { id: 'vara', t: fishT } : swingTool && TOOL_ANIMS[swingTool] ? { id: swingTool, t: useT, recolhe: reel } : null
      const animTool = !!myUse || (!swingTool && !!heldTool())
      const hop = swing > 0 && !animTool ? -Math.round(Math.sin(k * Math.PI) * 2) : 0 // "pulinho" ao usar a ferramenta
      const toolId = animTool ? null : swingTool
      if (toolId && me.dir === 'up') drawTool(me.px, me.py, me.dir, toolId, swingTool ? k : 0.5) // de costas: a ferramenta fica atrás
      // arma do RPG: um brilho pulsando no chão, em volta do pé (a cor diz o nível)
      const glow = weaponGlow(saveRef.current)
      if (glow) {
        const pulse = 0.35 + Math.sin(time * 3) * 0.12
        ctx.save()
        ctx.globalAlpha = pulse
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.ellipse(Math.round(me.px), Math.round(me.py), 9, 4, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = pulse * 0.6
        for (let i = 0; i < 3; i += 1) {
          const a = time * 1.6 + (i * Math.PI * 2) / 3
          ctx.fillRect(Math.round(me.px + Math.cos(a) * 8), Math.round(me.py - 10 - Math.sin(time * 2 + i) * 6), 1, 1)
        }
        ctx.restore()
      }
      const drawn = animTool && drawWithTool(ctx, hero, { dir: me.dir, walking, frame: Math.floor(me.anim), held: heldTool(), use: myUse, skin: skinOf(charRef.current) }, me.px - 8, me.py - 30)
      if (!drawn) ctx.drawImage(hero, frame * T, walking ? 32 : 0, T, 32, Math.round(me.px - 8), Math.round(me.py - 30) + hop, T, 32)
      if (toolId && me.dir !== 'up') drawTool(me.px, me.py, me.dir, toolId, swingTool ? k : 0.5)
    }
  }
}
