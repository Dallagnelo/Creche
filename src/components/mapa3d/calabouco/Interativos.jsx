import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { espinhoAlto } from '../../../lib/mapa3d/calabouco/regras'
import { MUNDO } from '../../../lib/mapa3d/calabouco/mundo'
import { clonar } from './usePecasCalabouco'

// Peças que mexem: porta do chefe (desce quando abre), espinhos (sobem e descem) e baús (tampa abre).
// O estado vem de `jogo` (ver useJogoCalabouco); aqui só desenha.

function Porta({ pecas, jogo }) {
  const { obj, folha } = useMemo(() => {
    const o = clonar(pecas, 'wall_doorway')
    return { obj: o, folha: o?.getObjectByName('wall_doorway_door') }
  }, [pecas])
  useFrame((_, dt) => {
    if (!folha) return
    const alvo = jogo.current.portaAberta ? -4.2 : 0
    folha.position.y += (alvo - folha.position.y) * Math.min(1, dt * 1.5)
  })
  if (!obj || !MUNDO.porta) return null
  return <primitive object={obj} position={[MUNDO.porta.x, 0, MUNDO.porta.z]} />
}

function Espinho({ pecas, jogo, sp }) {
  const { obj, pontas } = useMemo(() => {
    const o = clonar(pecas, 'floor_tile_big_spikes')
    return { obj: o, pontas: o?.getObjectByName('spikes') }
  }, [pecas])
  const y = useRef(0)
  useFrame((_, dt) => {
    if (!pontas) return
    const alvo = espinhoAlto(sp, jogo.current.tempo) ? 0 : -1.9
    y.current += (alvo - y.current) * Math.min(1, dt * (alvo === 0 ? 18 : 4)) // sobe de repente, desce devagar
    pontas.position.y = y.current
  })
  if (!obj) return null
  return <primitive object={obj} position={[sp.x, 0, sp.z]} />
}

function Bau({ pecas, jogo, bau }) {
  const nome = bau.ouro ? 'chest_gold' : 'chest'
  const { obj, tampa } = useMemo(() => {
    const o = clonar(pecas, nome)
    return { obj: o, tampa: o?.getObjectByName(`${nome}_lid`) }
  }, [pecas, nome])
  useFrame((_, dt) => {
    if (!tampa) return
    const alvo = jogo.current.bausAbertos[bau.id] ? -1.9 : 0
    tampa.rotation.x += (alvo - tampa.rotation.x) * Math.min(1, dt * 4)
  })
  if (!obj) return null
  return <primitive object={obj} position={[bau.x, 0, bau.z - 1]} />
}

export default function Interativos({ pecas, jogo }) {
  return (
    <group>
      <Porta pecas={pecas} jogo={jogo} />
      {MUNDO.espinhos.map((sp) => (
        <Espinho key={`${sp.col}-${sp.lin}`} pecas={pecas} jogo={jogo} sp={sp} />
      ))}
      {MUNDO.baus.map((b) => (
        <Bau key={b.id} pecas={pecas} jogo={jogo} bau={b} />
      ))}
    </group>
  )
}
