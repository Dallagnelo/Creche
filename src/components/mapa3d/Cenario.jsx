import { ARVORES, CASAS, FLORES, PEDRAS } from '../../lib/mapa3d/mapa'

// Tudo que fica em pé no mapa: árvores, pedras, flores e casas. Formas simples (low poly) feitas em código.

function Arvore({ x, z, escala, giro, tipo }) {
  return (
    <group position={[x, 0.1, z]} scale={escala} rotation-y={giro}>
      <mesh position-y={0.6} castShadow>
        <cylinderGeometry args={[0.15, 0.22, 1.2, 6]} />
        <meshStandardMaterial color="#8a5a32" flatShading />
      </mesh>
      {tipo === 'pinheiro' ? (
        <>
          <mesh position-y={1.6} castShadow>
            <coneGeometry args={[0.95, 1.6, 7]} />
            <meshStandardMaterial color="#2f7d4a" flatShading />
          </mesh>
          <mesh position-y={2.4} castShadow>
            <coneGeometry args={[0.65, 1.2, 7]} />
            <meshStandardMaterial color="#38915a" flatShading />
          </mesh>
        </>
      ) : (
        <mesh position-y={1.75} castShadow>
          <icosahedronGeometry args={[0.95, 0]} />
          <meshStandardMaterial color="#4ea64a" flatShading />
        </mesh>
      )}
    </group>
  )
}

function Pedra({ x, z, escala, giro }) {
  return (
    <mesh position={[x, 0.2 * escala, z]} scale={[escala, escala * 0.7, escala]} rotation-y={giro} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.8, 0]} />
      <meshStandardMaterial color="#9aa0a6" flatShading />
    </mesh>
  )
}

function Casa({ x, z, w, d, h, parede, telhado, giro }) {
  return (
    <group position={[x, 0.1, z]} rotation-y={giro}>
      <mesh position-y={h / 2} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={parede} />
      </mesh>
      {/* telhado de duas águas: cilindro de 3 lados deitado, com a quina para cima e a cumeeira no sentido da fundura */}
      <mesh position-y={h + (w + 0.6) / Math.sqrt(3) / 2} rotation-x={-Math.PI / 2} scale={[1, d + 0.6, 1]} castShadow>
        <cylinderGeometry args={[(w + 0.6) / Math.sqrt(3), (w + 0.6) / Math.sqrt(3), 1, 3]} />
        <meshStandardMaterial color={telhado} flatShading />
      </mesh>
      {/* porta e janelas na frente (lado +z) */}
      <mesh position={[0, 0.8, d / 2 + 0.01]}>
        <planeGeometry args={[0.9, 1.6]} />
        <meshStandardMaterial color="#6b4226" />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (w / 2 - 0.9), h * 0.6, d / 2 + 0.01]}>
          <planeGeometry args={[0.8, 0.7]} />
          <meshStandardMaterial color="#bfe6ff" emissive="#7fb8e0" emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  )
}

export default function Cenario() {
  return (
    <group>
      {ARVORES.map((a, i) => (
        <Arvore key={`a${i}`} {...a} />
      ))}
      {PEDRAS.map((p, i) => (
        <Pedra key={`p${i}`} {...p} />
      ))}
      {FLORES.map((f, i) => (
        <mesh key={`f${i}`} position={[f.x, 0.2, f.z]}>
          <sphereGeometry args={[0.09, 5, 4]} />
          <meshStandardMaterial color={f.cor} />
        </mesh>
      ))}
      {CASAS.map((c, i) => (
        <Casa key={`c${i}`} {...c} />
      ))}
    </group>
  )
}
