import { useEffect, useState } from 'react'

// "Luz nova" da sala: teste só do admin, guardado neste navegador.
// '' = luz de sempre; 'agora' = luz nova seguindo a hora; um número = luz nova fixa naquela hora (para comparar).
const KEY = 'sala-luz-nova'
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export const LIGHT_OPTIONS = [
  { value: '', label: 'Luz de sempre' },
  { value: 'agora', label: 'Luz nova · agora' },
  { value: '8', label: 'Luz nova · manhã' },
  { value: '13', label: 'Luz nova · tarde' },
  { value: '17.4', label: 'Luz nova · pôr do sol' },
  { value: '21', label: 'Luz nova · noite' },
]

/** Liga/desliga a luz nova no desenho da sala (só para admin). */
export function useRoomLight({ stateRef, isAdmin }) {
  const [light, setLight] = useState(read)
  useEffect(() => {
    const st = stateRef.current
    st.ambience = !!isAdmin && light !== ''
    st.ambienceHour = light && light !== 'agora' ? Number(light) : null
    st.clockAt = -9 // recalcula dia/noite já no próximo quadro
    try {
      localStorage.setItem(KEY, light)
    } catch {
      // sem armazenamento: vale só nesta visita
    }
  }, [light, isAdmin, stateRef])
  return [light, setLight]
}
