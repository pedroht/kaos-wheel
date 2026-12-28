import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store'

const QUICK = [1, 5, 10]

export default function MembersPage() {
  const { members, adjustPoints, setPoints, setExclude, canEdit } = useStore()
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
        <h1>Membros do Kaos</h1>
        <p className="muted">
          {members.length} membros ·{' '}
          {canEdit ? 'clique em um nome para editar os pontos' : <>só admins editam pontos (<Link to="/admin">entrar</Link>)</>}
        </p>
      </div>

      <div className={'members-layout' + (current ? ' has-panel' : '')}>
        <section className="card members-card">
          <input
            className="search"
            placeholder="Buscar membro…"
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
                  {m.exclude && <span className="badge b-excluded" title="Exclude from train = Sim">fora do trem</span>}
                  <span className="m-points mono">{m.points} pts</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="muted center pad">Ninguém encontrado.</li>}
          </ul>
        </section>

        {current && (
          <aside className="card panel">
            <button className="close" onClick={() => setSelected(null)} aria-label="Fechar">×</button>
            <div className="panel-head">
              <span className="avatar big">{current.name.charAt(0).toUpperCase()}</span>
              <h2>{current.name}</h2>
            </div>

            <div className="points-display">
              <span className="points-value mono">{current.points}</span>
              <span className="muted">pontos</span>
            </div>
            <p className="hint center" style={{ marginTop: '-0.75rem' }}>Remover mais do que a pessoa tem deixa em 0.</p>

            <div className="train-toggle" role="group" aria-label="Trem da noite">
              <span className="train-label">Trem da noite</span>
              <div className="segmented">
                <button className={!current.exclude ? 'on in' : ''} onClick={() => setExclude(current.name, false)}>No trem</button>
                <button className={current.exclude ? 'on out' : ''} onClick={() => setExclude(current.name, true)}>Fora do trem</button>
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
                placeholder="Valor"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <button className="btn plus" disabled={!customOk} onClick={() => { add(Math.abs(customValue)); setCustom('') }}>Adicionar</button>
              <button className="btn minus" disabled={!customOk || current.points === 0} onClick={() => { add(-Math.abs(customValue)); setCustom('') }}>Remover</button>
            </div>

            <button
              className="btn danger wide"
              disabled={current.points === 0}
              onClick={() => {
                if (confirm(`Zerar os pontos de ${current.name}?`)) setPoints(current.name, 0)
              }}
            >
              Remover todos os pontos
            </button>
          </aside>
        )}
      </div>
    </div>
  )
}
