import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { useI18n } from '../i18n'

/** Admin logado / link para entrar, no canto da barra superior. */
export function AccountChip() {
  const { admin, saving } = useStore()
  const { t } = useI18n()
  if (!admin)
    return (
      <Link to="/admin" className="btn ghost small login-btn" title={t('nav.login')}>
        🔑 {t('nav.loginShort')}
      </Link>
    )
  return (
    <div className="account">
      {saving && <span className="saving">{t('account.saving')}</span>}
      <Link to="/admin" className="admin-chip">
        <span className="admin-dot" /> Admin: <strong>{admin.name}</strong>
      </Link>
    </div>
  )
}

/** Faixa de estado: demo, carregando, erro. */
export function StatusBanner() {
  const { mode, status, error, reload } = useStore()
  const { t } = useI18n()
  if (mode === 'demo')
    return (
      <div className="banner info">
        <span><strong>{t('banner.demoTitle')}</strong>{t('banner.demo1')} <code>VITE_API_URL</code> {t('banner.demo2')}</span>
      </div>
    )
  if (status === 'error')
    return (
      <div className="banner error">
        <span>{t('banner.readError')} {error}</span>
        <button className="btn small" onClick={reload}>{t('banner.retry')}</button>
      </div>
    )
  if (status === 'loading') return <div className="banner info"><span className="pulse">{t('banner.loading')}</span></div>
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
