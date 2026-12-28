import { Link } from 'react-router-dom'
import { useStore } from '../store'

/** Admin logado / link para entrar, no canto da barra superior. */
export function AccountChip() {
  const { admin, saving } = useStore()
  if (!admin)
    return (
      <Link to="/admin" className="btn ghost small">
        🔑 Entrar como admin
      </Link>
    )
  return (
    <div className="account">
      {saving && <span className="saving">Salvando…</span>}
      <Link to="/admin" className="admin-chip">
        <span className="admin-dot" /> Admin: <strong>{admin.name}</strong>
      </Link>
    </div>
  )
}

/** Faixa de estado: demo, carregando, erro. */
export function StatusBanner() {
  const { mode, status, error, reload } = useStore()
  if (mode === 'demo')
    return (
      <div className="banner info">
        <span><strong>Modo demonstração</strong>: dados de exemplo, nada é salvo. Defina <code>VITE_API_URL</code> para usar a planilha.</span>
      </div>
    )
  if (status === 'error')
    return (
      <div className="banner error">
        <span>Não foi possível ler a planilha: {error}</span>
        <button className="btn small" onClick={reload}>Tentar de novo</button>
      </div>
    )
  if (status === 'loading') return <div className="banner info"><span className="pulse">Carregando planilha…</span></div>
  return null
}

export function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={'toast ' + t.kind} onClick={() => dismissToast(t.id)}>{t.text}</div>
      ))}
    </div>
  )
}
