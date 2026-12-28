import { useMemo } from 'react'
import { useStore } from '../store'
import { LEADERBOARD_SIZE } from '../data/mock'
import { useI18n } from '../i18n'

export default function LeaderboardPage() {
  const { members } = useStore()
  const { t } = useI18n()

  const rows = useMemo(() => {
    // sort é estável: em caso de empate vale a ordem da planilha
    const sorted = [...members].sort((a, b) => b.points - a.points)
    let rank = 0
    const ranked = sorted.map((m) => {
      if (m.exclude) return { ...m, rank: null as number | null, chosen: false }
      rank++
      return { ...m, rank, chosen: rank <= LEADERBOARD_SIZE }
    })
    // Escolhidos primeiro; depois o resto (inclusive quem está fora do trem), por pontos
    return [...ranked.filter((r) => r.chosen), ...ranked.filter((r) => !r.chosen)]
  }, [members])

  const chosenCount = rows.filter((r) => r.chosen).length
  // Linha divisória logo depois do último escolhido
  const lastChosenIndex = rows.reduce((last, r, i) => (r.chosen ? i : last), -1)

  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('lb.title')}</h1>
        <p className="muted">
          {t('lb.desc1', { n: LEADERBOARD_SIZE })} <strong className="chosen-word">{t('lb.chosen')}</strong>{t('lb.desc2')}
        </p>
      </div>

      <div className="card table-card">
        <table className="table leaderboard">
          <thead>
            <tr>
              <th className="rank">#</th>
              <th>{t('lb.name')}</th>
              <th className="num">{t('lb.points')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.name}
                className={[
                  r.chosen ? 'chosen' : '',
                  r.exclude ? 'excluded-row' : '',
                  r.rank !== null && r.rank <= 3 && r.chosen ? 'top-' + r.rank : '',
                  i === lastChosenIndex && i < rows.length - 1 ? 'cutoff' : '',
                ].join(' ')}
              >
                <td className="rank">
                  {r.rank === null ? '—' : r.chosen ? <span className={'medal' + (r.rank <= 3 ? ' m-' + r.rank : '')}>{r.rank}</span> : r.rank}
                </td>
                <td>
                  <span className="lb-name">{r.name}</span>
                  {r.chosen && r.rank !== null && (
                    // Sempre em par: posição ímpar = Condutor, par = VIP
                    r.rank % 2 === 1
                      ? <span className="badge b-condutor">{t('role.Condutor')}</span>
                      : <span className="badge b-vip">{t('role.VIP')}</span>
                  )}
                  {r.exclude && <span className="badge b-excluded">{t('common.outOfTrain')}</span>}
                </td>
                <td className="num mono strong">{r.points}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={3} className="muted center pad">{t('lb.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="muted small center">{t('lb.footer', { c: chosenCount, n: rows.length })}</p>
    </div>
  )
}
