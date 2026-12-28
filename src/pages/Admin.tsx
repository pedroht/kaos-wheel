import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import { useI18n } from '../i18n'

export default function AdminPage() {
  const s = useStore()
  const { t, locale } = useI18n()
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
        <h1>{t('adm.title')}</h1>
        <p className="muted">{t('adm.desc')}</p>
      </div>

      <section className="card form section">
        <fieldset className="group">
          <legend>{t('adm.access')}</legend>
          {s.admin ? (
            <div className="connect">
              <span>{t('adm.loggedAs')} <strong>{s.admin.name}</strong></span>
              <div className="spacer" />
              <button className="btn ghost small" onClick={s.logout}>{t('adm.logout')}</button>
            </div>
          ) : (
            <form className="connect" onSubmit={submitLogin}>
              <input
                className="mono grow-input"
                type="password"
                autoComplete="current-password"
                placeholder={t('adm.keyPh')}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                disabled={s.mode !== 'live'}
              />
              <button className="btn primary" disabled={s.mode !== 'live' || key.trim().length < 16 || loggingIn}>
                {loggingIn ? t('adm.checking') : t('adm.login')}
              </button>
            </form>
          )}
          {loginError && <p className="hint error-text">{loginError}</p>}
          {!s.admin && (
            <p className="hint">
              {s.mode === 'live'
                ? t('adm.keyHint')
                : t('adm.noSheet')}
            </p>
          )}
        </fieldset>

        {s.mode === 'live' && (
          <div className="connect hint">
            {s.status === 'loading' && <span>{t('adm.reading')}</span>}
            {s.status === 'error' && <span className="error-text">{s.error}</span>}
            {s.status === 'ready' && (
              <span className="ok">
                ✓ {t('adm.status', { title: s.title ?? '', m: s.members.length, h: s.history.length })}
                {s.updatedAt && t('adm.updated', { time: s.updatedAt.toLocaleTimeString(locale) })}
              </span>
            )}
            <div className="spacer" />
            <button className="btn ghost small" onClick={s.reload}>↻ {t('adm.reload')}</button>
          </div>
        )}
      </section>
    </div>
  )
}
