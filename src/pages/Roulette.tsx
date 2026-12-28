import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Wheel, { rotationFor } from '../components/Wheel'
import { useStore } from '../store'
import type { RoleType } from '../data/mock'
import { useI18n } from '../i18n'

const SPIN_MS = 4500
const MAX_NAMES = 100
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Tab = 'winners' | 'history'

function formatDate(value: string, locale: string) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value // texto como veio da planilha
  return d.toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function RoulettePage() {
  const { members, winners, setWinner, resetRound, history, addHistory, clearHistory, mode, canEdit } = useStore()
  const { t, locale } = useI18n()
  const names = useMemo(() => members.slice(0, MAX_NAMES).map((m) => m.name), [members])

  // Nomes desenhados na roda: só quem ainda pode ser sorteado nesta rodada
  const [wheelNames, setWheelNames] = useState<string[]>(() => names.filter((n) => !winners.used.includes(n)))
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState<RoleType | null>(null)
  const [highlight, setHighlight] = useState<number | null>(null)
  const [tab, setTab] = useState<Tab>('winners')

  // Quando a lista de membros muda (ex.: carregou da planilha), redesenha a roda
  useEffect(() => {
    if (spinning) return
    setWheelNames(names.filter((n) => !winners.used.includes(n)))
    setHighlight(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names])

  async function spinFor(type: RoleType, used: string[], reroll: boolean) {
    const pool = names.filter((n) => !used.includes(n))
    if (pool.length === 0) return null
    const idx = Math.floor(Math.random() * pool.length)
    setWheelNames(pool) // remove da roda quem já saiu antes de girar
    setHighlight(null)
    setSpinning(type)
    setRotation((r) => rotationFor(idx, pool.length, r))
    await sleep(SPIN_MS + 150)
    setHighlight(idx)
    setWinner(type, pool[idx])
    addHistory(pool[idx], type, reroll)
    return pool[idx]
  }

  async function rollBoth() {
    if (spinning || names.length < 2) return
    setTab('winners')
    resetRound()
    const condutor = await spinFor('Condutor', [], false)
    if (condutor) {
      await sleep(900)
      await spinFor('VIP', [condutor], false)
    }
    setSpinning(null)
  }

  // Re-roll: ninguém que já saiu nesta rodada (nem quem perdeu a vez) volta para a roda
  async function reroll(type: RoleType) {
    if (spinning) return
    await spinFor(type, winners.used, true)
    setSpinning(null)
  }

  const remaining = names.filter((n) => !winners.used.includes(n)).length
  const skipped = winners.used.filter((n) => n !== winners.condutor && n !== winners.vip)
  const busy = spinning !== null

  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('rl.title')}</h1>
        <p className="muted">{t('rl.subtitle', { n: names.length })}</p>
      </div>

      <div className="roulette-layout">
        <section className="card wheel-card">
          {!canEdit && (
            <div className="notice">
              {t('rl.visitor')} <Link to="/admin">{t('nav.login')}</Link>
            </div>
          )}
          <Wheel names={wheelNames} rotation={rotation} durationMs={SPIN_MS} highlight={highlight} />
          <div className="spin-status">
            {spinning ? <span className="pulse">{t('rl.drawing', { role: t(`role.${spinning}`) })}</span> : <span className="muted">{t('rl.ready')}</span>}
          </div>
          <button className="btn primary big" onClick={rollBoth} disabled={busy || names.length < 2}>
            {busy ? t('rl.spinning') : t('rl.spin')}
          </button>
        </section>

        <aside className="card side">
          <div className="tabs">
            <button className={'tab' + (tab === 'winners' ? ' active' : '')} onClick={() => setTab('winners')}>{t('rl.winners')}</button>
            <button className={'tab' + (tab === 'history' ? ' active' : '')} onClick={() => setTab('history')}>
              {t('rl.history')} <span className="count">{history.length}</span>
            </button>
          </div>

          {tab === 'winners' && (
            <div className="winners">
              <WinnerSlot
                label="Condutor"
                name={winners.condutor}
                loading={spinning === 'Condutor'}
                disabled={busy || !winners.condutor || remaining === 0}
                onReroll={() => reroll('Condutor')}
              />
              <WinnerSlot
                label="VIP"
                name={winners.vip}
                loading={spinning === 'VIP'}
                disabled={busy || !winners.vip || remaining === 0}
                onReroll={() => reroll('VIP')}
              />
              <div className="round-info">
                <span className="muted small">
                  {winners.used.length === 0
                    ? t('rl.namesOnWheel', { n: names.length })
                    : t('rl.remaining', { r: remaining, n: names.length })}
                </span>
                {skipped.length > 0 && (
                  <div className="skipped">
                    <span className="skipped-label">{t('rl.skipped')}</span>
                    {skipped.map((n) => <span key={n} className="skipped-name">{n}</span>)}
                  </div>
                )}
              </div>
              <button className="btn wide" onClick={rollBoth} disabled={busy || names.length < 2}>
                ↻ {t('rl.again')}
              </button>
            </div>
          )}

          {tab === 'history' && (
            <div className="history">
              {history.length === 0 ? (
                <p className="muted center pad">{t('rl.empty')}</p>
              ) : (
                <ul className="history-list">
                  {history.map((h) => (
                    <li key={h.id}>
                      <span className={'badge ' + (h.type === 'Condutor' ? 'b-condutor' : 'b-vip')}>{t(`role.${h.type}`)}</span>
                      <span className="h-name">{h.name}</span>
                      {h.reroll && <span className="badge b-reroll">re-roll</span>}
                      <span className="h-meta">
                        <span className="h-date">{formatDate(h.date, locale)}</span>
                        {h.by && <span className="h-by">{t('rl.by', { name: h.by })}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {history.length > 0 && mode === 'demo' && (
                <button className="btn ghost small" onClick={clearHistory} disabled={busy}>{t('rl.clear')}</button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function WinnerSlot(props: { label: RoleType; name: string | null; loading: boolean; disabled: boolean; onReroll: () => void }) {
  const { t } = useI18n()
  const role = t(`role.${props.label}`)
  const cls = props.label === 'Condutor' ? 'slot-condutor' : 'slot-vip'
  return (
    <div className={'slot ' + cls}>
      <div className="slot-info">
        <span className="slot-label">{role}</span>
        <span className={'slot-name' + (props.loading ? ' pulse' : '')}>
          {props.loading ? '…' : props.name ?? '—'}
        </span>
      </div>
      <button className="btn icon" onClick={props.onReroll} disabled={props.disabled} title={`Re-roll ${role}`}>
        ↻ Re-roll
      </button>
    </div>
  )
}
