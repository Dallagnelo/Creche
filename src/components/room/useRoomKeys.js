import { useEffect } from 'react'

/** Teclado da sala: ENTER abre o chat (como nos jogos) e ESC fecha o pop-up aberto (TV, DJ, móveis). */
export function useRoomKeys({ deco, panel, setPanel, chatInputRef }) {
  useEffect(() => {
    if (deco) return undefined
    const onEnter = (event) => {
      if (event.key !== 'Enter' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select, button, a, [contenteditable="true"], [role="dialog"]')) return
      if (document.querySelector('[aria-modal="true"]')) return // alguma janela aberta (perfil, Pokédex...)
      const input = chatInputRef.current
      if (!input || !input.offsetParent) return
      event.preventDefault()
      input.focus()
    }
    window.addEventListener('keydown', onEnter)
    return () => window.removeEventListener('keydown', onEnter)
  }, [deco])
  // ESC fecha o pop-up aberto da sala (TV, DJ, móveis), quando não está digitando
  useEffect(() => {
    if (!panel) return undefined
    const onEsc = (event) => {
      if (event.key !== 'Escape' || event.target.closest?.('input, textarea, select')) return
      if (document.querySelector('[aria-modal="true"]')) return
      setPanel(null)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [panel])
}
