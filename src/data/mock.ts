export type RoleType = 'Condutor' | 'VIP'

/** Quantos membros aparecem no leaderboard (top N por pontos, sem os excluídos do trem). */
export const LEADERBOARD_SIZE = 14

export interface Member {
  name: string
  points: number
  /** "Exclude from train" = Sim na planilha. */
  exclude: boolean
}

export interface HistoryEntry {
  id: string
  name: string
  type: RoleType
  reroll: boolean
  date: string // ISO (local) ou texto vindo da planilha
  /** Admin que rodou (vem da planilha). */
  by?: string
}

const NAMES = [
  'Ragnar', 'Valkyria', 'Thor_BR', 'Nyx', 'Kraken', 'Lilith', 'Zephyr', 'Morgana',
  'Bjorn', 'Sombra', 'Fenrir', 'Athena', 'Loki', 'Hela', 'Odin', 'Freya',
  'Tyr', 'Medusa', 'Hades', 'Persefone', 'Ares', 'Selene', 'Kratos', 'Hecate',
  'Draven', 'Raven', 'Kaiser', 'Luna', 'Blaze', 'Vortex',
]

export const mockMembers: Member[] = NAMES.map((name, i) => ({
  name,
  points: ((i * 37) % 60) + (i % 3 === 0 ? 15 : 0),
  exclude: i % 7 === 3,
}))

const now = Date.now()
export const mockHistory: HistoryEntry[] = [
  { id: 'h6', name: 'Loki', type: 'VIP', reroll: true, date: new Date(now - 1000 * 60 * 3).toISOString() },
  { id: 'h5', name: 'Nyx', type: 'VIP', reroll: false, date: new Date(now - 1000 * 60 * 4).toISOString() },
  { id: 'h4', name: 'Ragnar', type: 'Condutor', reroll: false, date: new Date(now - 1000 * 60 * 5).toISOString() },
  { id: 'h3', name: 'Freya', type: 'VIP', reroll: false, date: new Date(now - 1000 * 60 * 60 * 24).toISOString() },
  { id: 'h2', name: 'Kraken', type: 'Condutor', reroll: true, date: new Date(now - 1000 * 60 * 60 * 24 - 60000).toISOString() },
  { id: 'h1', name: 'Hela', type: 'Condutor', reroll: false, date: new Date(now - 1000 * 60 * 60 * 24 - 120000).toISOString() },
]
