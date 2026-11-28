import { useState } from "react";
import EscolhaBoneco from "./EscolhaBoneco";
import Joystick from "./Joystick";
import Mapa3dCena from "./Mapa3dCena";
import Calabouco from "./calabouco/Calabouco";
import useBonecoEscolhido from "./useBonecoEscolhido";
import useControles from "./useControles";

const DICAS = {
  ilha: "PC: WASD ou setas para andar, espaço pula, C comemora, Q/E giram a câmera.",
  masmorra:
    "PC: WASD anda, J ou clique bate, segure K defende, Q/E giram a câmera.",
};

// O mapa 3D com os controles por cima: analógico e botões no celular, teclado no PC.
// `mapa`: 'ilha' (passeio) ou 'masmorra' (com luta).
export default function Mapa3d({ mapa = "ilha" }) {
  const controles = useControles();
  const [boneco, setBoneco] = useBonecoEscolhido();
  const [tela, setTela] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const girar = (k) => () => {
    controles.current.giro += k;
  };
  return (
    <div className={`m3d-palco${tela ? " is-cheia" : ""}`}>
      {mapa === "masmorra" ? (
        <Calabouco controles={controles} boneco={boneco} />
      ) : (
        <Mapa3dCena controles={controles} boneco={boneco} />
      )}
      <div className="m3d-dica">{DICAS[mapa]}</div>
      <div className="m3d-botoes m3d-botoes-topo">
        <button
          type="button"
          className="m3d-texto"
          onClick={() => setEscolhendo((v) => !v)}
          aria-expanded={escolhendo}
        >
          🧑 {boneco.nome}
        </button>
        <button
          type="button"
          onClick={() => setTela((v) => !v)}
          aria-label={tela ? "Sair da tela cheia" : "Tela cheia"}
        >
          {tela ? "✕" : "⛶"}
        </button>
      </div>
      {escolhendo && (
        <EscolhaBoneco
          atual={boneco.id}
          escolher={setBoneco}
          fechar={() => setEscolhendo(false)}
        />
      )}
      <Joystick controles={controles} />
      {mapa === "ilha" && (
        <div className="m3d-botoes m3d-botoes-acao">
          <button
            type="button"
            onClick={girar(1)}
            aria-label="Girar câmera para a esquerda"
          >
            ⟲
          </button>
          <button
            type="button"
            onClick={girar(-1)}
            aria-label="Girar câmera para a direita"
          >
            ⟳
          </button>
          <button
            type="button"
            onClick={() => (controles.current.festa = true)}
            aria-label="Comemorar"
          >
            🎉
          </button>
          <button
            type="button"
            className="m3d-pular"
            onClick={() => (controles.current.pular = true)}
            aria-label="Pular"
          >
            ⤒
          </button>
        </div>
      )}
    </div>
  );
}
