import { useState, type FormEvent } from 'react'
import { useStore } from '../store'

export default function AdminPage() {
  const s = useStore()
  const [key, setKey] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)

  async function submitLogin(e: FormEvent) {
    e.preventDefault()
    setLoggingIn(true)
    setLoginError(null)
    try {
      await s.login(key)
      setKey('')
    } catch (err) {
      setLoginError((err as Error).message)
    } finally {
      setLoggingIn(false)
    }
  }

  return (
    <div className="page narrow">
      <div className="page-head">
        <h1>Admin</h1>
        <p className="muted">Admins podem girar a roleta salvando no histórico e alterar os pontos dos membros.</p>
      </div>

      <section className="card form section">
        <fieldset className="group">
          <legend>Acesso de admin</legend>
          {s.admin ? (
            <div className="connect">
              <span>Você está como <strong>{s.admin.name}</strong></span>
              <div className="spacer" />
              <button className="btn ghost small" onClick={s.logout}>Sair</button>
            </div>
          ) : (
            <form className="connect" onSubmit={submitLogin}>
              <input
                className="mono grow-input"
                type="password"
                autoComplete="current-password"
                placeholder="Sua chave de admin"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                disabled={s.mode !== 'live'}
              />
              <button className="btn primary" disabled={s.mode !== 'live' || key.trim().length < 16 || loggingIn}>
                {loggingIn ? 'Verificando…' : 'Entrar'}
              </button>
            </form>
          )}
          {loginError && <p className="hint error-text">{loginError}</p>}
          {!s.admin && (
            <p className="hint">
              {s.mode === 'live'
                ? 'A chave fica salva só neste navegador. Peça a sua para quem cuida da planilha.'
                : 'O site está sem planilha configurada (variável VITE_API_URL), então não é possível entrar.'}
            </p>
          )}
        </fieldset>

        {s.mode === 'live' && (
          <div className="connect hint">
            {s.status === 'loading' && <span>Lendo planilha…</span>}
            {s.status === 'error' && <span className="error-text">{s.error}</span>}
            {s.status === 'ready' && (
              <span className="ok">
                ✓ {s.title}: {s.members.length} membros, {s.history.length} rolagens
                {s.updatedAt && ` · atualizado às ${s.updatedAt.toLocaleTimeString('pt-BR')}`}
              </span>
            )}
            <div className="spacer" />
            <button className="btn ghost small" onClick={s.reload}>↻ Recarregar</button>
          </div>
        )}
      </section>
    </div>
  )
}
