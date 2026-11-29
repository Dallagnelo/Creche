import { Component } from 'react'

// Rede de proteção: se uma tela quebrar, mostra um aviso no lugar dela
// em vez de deixar o site inteiro em branco. O menu continua funcionando.
// Use `key` (ex.: a rota atual) para "zerar" o erro quando a pessoa muda de tela.

// Depois de uma atualização do site, um pedaço de código antigo pode não existir mais.
// Nesse caso, recarregar uma vez resolve.
function isChunkError(error) {
  const text = String(error?.message || '')
  return /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|ChunkLoadError/i.test(text)
}

const RELOAD_KEY = 'creche-erro-recarregou'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info?.componentStack)
    if (isChunkError(error)) {
      try {
        // Só recarrega uma vez por sessão, para não entrar em loop.
        if (!sessionStorage.getItem(RELOAD_KEY)) {
          sessionStorage.setItem(RELOAD_KEY, '1')
          window.location.reload()
        }
      } catch {
        /* sem sessionStorage: segue mostrando o aviso */
      }
    }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const full = this.props.full
    return (
      <div className={`error-boundary${full ? ' error-boundary-full' : ''}`} role="alert">
        <span className="error-boundary-icon" aria-hidden="true">😵</span>
        <h2>Algo deu errado nesta tela</h2>
        <p className="muted">
          {isChunkError(error)
            ? 'O site foi atualizado. Recarregue para pegar a versão nova.'
            : 'O resto do site continua funcionando. Tente recarregar ou volte para o início.'}
        </p>
        <div className="error-boundary-actions">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Recarregar
          </button>
          <a className="btn btn-ghost" href="/">
            Ir para o início
          </a>
        </div>
      </div>
    )
  }
}
