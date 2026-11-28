import { ABATES_PORTA } from '../../../lib/mapa3d/calabouco/planta'

const OBJETIVO = {
  chefe: '🚪 Porta aberta: vá ao norte',
  bau: '💰 Abra o baú de ouro',
  fim: '🏆 Masmorra concluída!',
}

// Placar da masmorra por cima do jogo: vida, esqueletos para abrir a porta, vida do chefe e avisos.
export default function HudCalabouco({ hud, vidaMax }) {
  const pct = Math.max(0, (hud.vida / vidaMax) * 100)
  return (
    <>
      <div className="m3d-hud" aria-live="polite">
        <div className="m3d-vida" role="meter" aria-label="Vida" aria-valuenow={hud.vida} aria-valuemin={0} aria-valuemax={vidaMax}>
          <span style={{ width: `${pct}%` }} className={pct < 30 ? 'is-baixa' : ''} />
          <b>❤ {hud.vida}</b>
        </div>
        <div className="m3d-objetivo">{OBJETIVO[hud.fase] ?? `💀 ${Math.min(hud.abates, ABATES_PORTA)}/${ABATES_PORTA} para abrir a porta`}</div>
      </div>
      {hud.chefe != null && (
        <div className="m3d-chefe">
          <b>Rei Esqueleto</b>
          <div className="m3d-vida is-chefe">
            <span style={{ width: `${(hud.chefe / hud.chefeMax) * 100}%` }} />
          </div>
        </div>
      )}
      {hud.msg && <div className="m3d-msg">{hud.msg}</div>}
    </>
  )
}
