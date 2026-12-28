import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import AdminPage from './pages/Admin'
import RoulettePage from './pages/Roulette'
import LeaderboardPage from './pages/Leaderboard'
import MembersPage from './pages/Members'
import { AccountChip, StatusBanner, Toasts } from './components/AccountBar'

const links = [
  { to: '/', label: 'Roleta do Kaos', end: true },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/membros', label: 'Membros do Kaos' },
]

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">K</span>
          <span className="brand-name">KAOS</span>
        </div>
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="spacer" />
        <AccountChip />
      </header>
      <StatusBanner />
      <main className="content">
        <Routes>
          <Route path="/" element={<RoulettePage />} />
          <Route path="/roleta" element={<Navigate to="/" replace />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/membros" element={<MembersPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toasts />
    </div>
  )
}
