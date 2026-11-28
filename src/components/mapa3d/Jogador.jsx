import { Suspense, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Boneco from './Boneco'

const VELOCIDADE = 5 // metros por segundo
const GRAVIDADE = 22
const PULO = 7.5

// O jogador: lê os controles, move o boneco (com colisão), pula e leva a câmera junto.
// `mundo` diz como andar naquele mapa: { mover(x,z,nx,nz), inicio, camera: { deitada, emPe } }.
// `combate` (opcional, na masmorra) cuida de bater, defender e apanhar; passo() devolve true quando
// o boneco não pode andar (atacando, caído...).
// A posição fica num ref (`estado`) para, no multijogador, ser enviada aos outros sem mexer aqui.
export default function Jogador({ controles, estado, boneco, mundo, combate }) {
  const corpo = useRef()
  const anim = useRef({ vel: 0, noAr: false, festa: false })
  const alvoCam = useRef(new THREE.Vector3())
  const { camera, size } = useThree()
  if (!estado.current) estado.current = { x: mundo.inicio.x, z: mundo.inicio.z, y: 0, vy: 0, rot: mundo.inicio.rot ?? Math.PI, yaw: 0 }

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05) // aba voltando do fundo: não dá um salto gigante
    const c = controles.current
    const e = estado.current

    // câmera gira em passos de 45° (Q/E ou botões) e chega lá suavemente
    const yawAlvo = (c.giro * Math.PI) / 4
    e.yaw += (yawAlvo - e.yaw) * Math.min(1, dt * 8)

    const travado = combate ? combate.passo(dt, e, c, anim.current, boneco) : false

    // direção relativa à câmera: "para cima" no controle = para longe da câmera
    let ix = c.x
    let iy = c.y
    const forca = travado ? 0 : Math.min(1, Math.hypot(ix, iy))
    if (forca > 0.08) {
      const n = Math.hypot(ix, iy)
      ix /= n
      iy /= n
      const s = Math.sin(e.yaw)
      const co = Math.cos(e.yaw)
      const dx = ix * co - iy * s
      const dz = -ix * s - iy * co
      const passo = VELOCIDADE * forca * dt
      ;[e.x, e.z] = mundo.mover(e.x, e.z, e.x + dx * passo, e.z + dz * passo)
      // gira o boneco para onde anda, pelo caminho mais curto
      const alvo = Math.atan2(dx, dz)
      let dif = alvo - e.rot
      dif = Math.atan2(Math.sin(dif), Math.cos(dif))
      e.rot += dif * Math.min(1, dt * 12)
      anim.current.vel = VELOCIDADE * forca
      anim.current.festa = false
    } else {
      anim.current.vel = 0
    }

    // comemorar (tecla C ou botão): fica comemorando até andar
    if (c.festa) anim.current.festa = true
    c.festa = false

    // pulo simples
    if (c.pular && e.y <= 0 && !travado) e.vy = PULO
    c.pular = false
    e.vy -= GRAVIDADE * dt
    e.y = Math.max(0, e.y + e.vy * dt)
    if (e.y === 0) e.vy = Math.max(0, e.vy)
    anim.current.noAr = e.y > 0.05

    if (corpo.current) {
      corpo.current.position.set(e.x, 0.1 + e.y, e.z)
      corpo.current.rotation.y = e.rot
    }

    // câmera atrás e acima, seguindo com um pequeno atraso (fica mais gostoso de ver)
    const cam = size.width < size.height ? mundo.camera.emPe : mundo.camera.deitada
    alvoCam.current.set(e.x + Math.sin(e.yaw) * cam.dist, cam.altura + e.y * 0.3, e.z + Math.cos(e.yaw) * cam.dist)
    camera.position.lerp(alvoCam.current, Math.min(1, dt * 5))
    camera.lookAt(e.x, 1.2 + e.y * 0.5, e.z)
  })

  // trocar de boneco só recarrega o boneco (key): a posição e a câmera continuam
  return (
    <group ref={corpo}>
      <Suspense fallback={null}>
        <Boneco key={boneco.id} tipo={boneco} anim={anim} />
      </Suspense>
    </group>
  )
}
