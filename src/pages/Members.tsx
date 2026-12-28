import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { useI18n } from '../i18n'

const QUICK = [1, 5, 10]

export default function MembersPage() {
  const { members, adjustPoints, setPoints, setExclude, canEdit } = useStore()
  const { t } = useI18n()
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [custom, setCustom] = useState('')

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members
      .filter((m) => !q || m.name.toLowerCase().includes(q))
      .sort((a, b) => b.points - a.points)
  }, [members, query])

  const current = (canEdit && members.find((m) => m.name === selected)) || null
  const add = (delta: number) => current && adjustPoints(current.name, delta)
  const customValue = Number.parseInt(custom, 10)
  const customOk = Number.isFinite(customValue) && customValue !== 0

  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('mem.title')}</h1>
        <p className="muted">
          {t('mem.count', { n: members.length })} ·{' '}
          {canEdit ? t('mem.clickToEdit') : <>{t('mem.adminOnly')} (<Link to="/admin">{t('mem.login')}</Link>)</>}
        </p>
      </div>

      <div className={'members-layout' + (current ? ' has-panel' : '')}>
        <section className="card members-card">
          <input
            className="search"
            placeholder={t('mem.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="member-list">
            {list.map((m) => (
              <li key={m.name}>
                <button
                  className={'member-row' + (current && m.name === selected ? ' active' : '') + (canEdit ? '' : ' readonly')}
                  onClick={() => { if (!canEdit) return; setSelected(m.name); setCustom('') }}
                  tabIndex={canEdit ? 0 : -1}
                >
                  <span className="avatar">{m.name.charAt(0).toUpperCase()}</span>
                  <span className="m-name">{m.name}</span>
                  {m.exclude && <span className="badge b-excluded" title="Exclude from train = Sim">{t('common.outOfTrain')}</span>}
                  <span className="m-points mono">{m.points} pts</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="muted center pad">{t('mem.notFound')}</li>}
          </ul>
        </section>

        {current && (
          <aside className="card panel">
            <button className="close" onClick={() => setSelected(null)} aria-label={t('mem.close')}>×</button>
            <div className="panel-head">
              <span className="avatar big">{current.name.charAt(0).toUpperCase()}</span>
              <h2>{current.name}</h2>
            </div>

            <div className="points-display">
              <span className="points-value mono">{current.points}</span>
              <span className="muted">{t('mem.points')}</span>
            </div>
            <p className="hint center" style={{ marginTop: '-0.75rem' }}>{t('mem.zeroHint')}</p>

            <div className="train-toggle" role="group" aria-label={t('mem.nightTrain')}>
              <span className="train-label">{t('mem.nightTrain')}</span>
              <div className="segmented">
                <button className={!current.exclude ? 'on in' : ''} onClick={() => setExclude(current.name, false)}>{t('mem.inTrain')}</button>
                <button className={current.exclude ? 'on out' : ''} onClick={() => setExclude(current.name, true)}>{t('mem.outTrain')}</button>
              </div>
            </div>

            <div className="quick-grid">
              {QUICK.map((q) => (
                <button key={'p' + q} className="btn plus" onClick={() => add(q)}>+{q}</button>
              ))}
              {QUICK.map((q) => (
                <button key={'m' + q} className="btn minus" disabled={current.points === 0} onClick={() => add(-q)}>−{q}</button>
              ))}
            </div>

            <div className="custom">
              <input
                type="number"
                className="mono"
                placeholder={t('mem.value')}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <button className="btn plus" disabled={!customOk} onClick={() => { add(Math.abs(customValue)); setCustom('') }}>{t('mem.add')}</button>
              <button className="btn minus" disabled={!customOk || current.points === 0} onClick={() => { add(-Math.abs(customValue)); setCustom('') }}>{t('mem.remove')}</button>
            </div>

            <button
              className="btn danger wide"
              disabled={current.points === 0}
              onClick={() => {
                if (confirm(t('mem.confirmZero', { name: current.name }))) setPoints(current.name, 0)
              }}
            >
              {t('mem.removeAll')}
            </button>
          </aside>
        )}
      </div>
    </div>
  )
}
