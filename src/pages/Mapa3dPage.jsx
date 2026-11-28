import Mapa3d from '../components/mapa3d/Mapa3d'

// /mapa-3d: teste de um mapa pequeno em 3D (só admin). Carregado sob demanda para o Three.js
// não pesar o resto do site.
export default function Mapa3dPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mapa 3D</h1>
          <p className="page-sub">Teste: uma ilha pequena em 3D para andar com o boneco. Só o adm vê.</p>
        </div>
      </div>
      <Mapa3d />
    </>
  )
}
