import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  mockHistory, mockMembers,
  type HistoryEntry, type Member, type RoleType,
} from './data/mock'
import { API_URL, ApiError, fetchData, isValidApiUrl, post, type ApiData } from './api'
import { translate } from './i18n'

/** De quanto em quanto tempo os dados são relidos da planilha (com a aba visível). */
const POLL_MS = 30_000
/** Espera antes de gravar pontos, para juntar vários cliques (+1 +1 +5…) numa gravação só. */
const POINTS_DEBOUNCE_MS = 600

interface Winners {
  condutor: string | null
  vip: string | null
  /** Todos os nomes já sorteados nesta rodada (inclusive os que perderam a vez no re-roll). */
  used: string[]
}

export interface Admin {
  name: string
  key: string
}

/** demo: sem URL da API, dados de exemplo. live: lendo da planilha. */
export type Mode = 'demo' | 'live'
export type Status = 'idle' | 'loading' | 'ready' | 'error'

export interface Toast {
  id: number
  kind: 'error' | 'ok'
  text: string
}

interface Store {
  // conexão
  mode: Mode
  status: Status
  error: string | null
  title: string | null
  updatedAt: Date | null
  saving: boolean
  reload: () => Promise<void>
  // admin
  admin: Admin | null
  /** Pode alterar dados: admin logado (ou qualquer um no modo demo, que não salva nada). */
  canEdit: boolean
  login: (key: string) => Promise<void>
  logout: () => void
  // dados
  members: Member[]
  adjustPoints: (name: string, delta: number) => void
  setPoints: (name: string, value: number) => void
  /** true = fora do trem da noite (coluna "Exclude from train"). */
  setExclude: (name: string, exclude: boolean) => void
  history: HistoryEntry[]
  addHistory: (name: string, type: RoleType, reroll: boolean) => void
  clearHistory: () => void
  // roleta
  winners: Winners
  setWinner: (type: RoleType, name: string) => void
  resetRound: () => void
  // avisos
  toasts: Toast[]
  dismissToast: (id: number) => void
}

const Ctx = createContext<Store | null>(null)

function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])
  return [value, setValue] as const
}

/* ---------- conversão planilha -> app ---------- */

const toType = (s: string): RoleType => (/vip/i.test(s) ? 'VIP' : 'Condutor')

function mapData(d: ApiData) {
  return {
    members: d.members.map((m) => ({ ...m, exclude: Boolean(m.exclude) })),
    history: d.history.map((h, i) => ({ ...h, id: `s${i}-${h.date}-${h.name}`, type: toType(h.type) })),
  }
}

interface Pending {
  set?: number
  delta: number
  timer?: ReturnType<typeof setTimeout>
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = usePersisted<Admin | null>('kaos.admin', null)
  const [winners, setWinners] = usePersisted<Winners>('kaos.winners', { condutor: null, vip: null, used: [] })

  // URL do Apps Script vem só da variável de ambiente VITE_API_URL (definida no build)
  const apiUrl = API_URL
  const mode: Mode = isValidApiUrl(apiUrl) ? 'live' : 'demo'

  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [title, setTitle] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  // Dados de exemplo só no modo demo; com planilha começa vazio até carregar
  const [members, setMembers] = useState<Member[]>(() => (mode === 'demo' ? mockMembers : []))
  const [history, setHistory] = useState<HistoryEntry[]>(() => (mode === 'demo' ? mockHistory : []))
  const [toasts, setToasts] = useState<Toast[]>([])
  const [inFlight, setInFlight] = useState(0)

  const inFlightRef = useRef(0)
  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const pendingRef = useRef(new Map<string, Pending>())
  const membersRef = useRef(members)
  membersRef.current = members
  const adminRef = useRef(admin)
  adminRef.current = admin

  const notify = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 8000 : 3000)
  }, [])

  /* ---------- leitura ---------- */

  const load = useCallback(
    async (silent: boolean) => {
      if (mode !== 'live') return
      if (!silent) {
        setStatus('loading')
        setError(null)
      }
      try {
        const data = await fetchData(apiUrl)
        // Não sobrescreve enquanto há gravação pendente (evita "voltar" um valor que acabou de mudar)
        if (silent && (inFlightRef.current > 0 || pendingRef.current.size > 0)) return
        const m = mapData(data)
        setMembers(m.members)
        setHistory(m.history)
        setTitle(data.title)
        setUpdatedAt(new Date())
        setStatus('ready')
        setError(null)
      } catch (e) {
        if (!silent) {
          setStatus('error')
          setError((e as Error).message)
        }
      }
    },
    [mode, apiUrl],
  )

  const reload = useCallback(() => load(false), [load])

  // Carrega ao abrir / ao trocar a URL; no modo demo volta aos dados de exemplo
  useEffect(() => {
    if (mode === 'live') {
      setMembers([])
      setHistory([])
      reload()
    } else {
      setStatus('idle')
      setTitle(null)
      setMembers(mockMembers)
      setHistory(mockHistory)
    }
  }, [mode, reload])

  // Atualiza sozinho para quem está só olhando
  useEffect(() => {
    if (mode !== 'live') return
    const tick = () => document.visibilityState === 'visible' && load(true)
    const id = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [mode, load])

  /* ---------- admin ---------- */

  const login = useCallback(
    async (key: string) => {
      const res = await post<{ admin: string }>(apiUrl, key.trim(), { action: 'whoami' })
      setAdmin({ name: res.admin, key: key.trim() })
      notify('ok', translate('toast.welcome', { name: res.admin }))
    },
    [apiUrl, notify],
  )

  const logout = useCallback(() => setAdmin(null), [setAdmin])

  /* ---------- gravação (fila: uma operação por vez, na ordem) ---------- */

  const enqueue = useCallback(
    (job: (key: string) => Promise<void>) => {
      const key = adminRef.current?.key
      if (!key) return
      inFlightRef.current++
      setInFlight((n) => n + 1)
      queueRef.current = queueRef.current
        .then(() => job(key))
        .catch((e) => {
          notify('error', (e as Error).message)
          if (e instanceof ApiError && e.code === 'UNAUTHORIZED') setAdmin(null) // chave revogada
          load(true)
        })
        .finally(() => {
          inFlightRef.current--
          setInFlight((n) => n - 1)
        })
    },
    [notify, load, setAdmin],
  )

  const flushPoints = useCallback(
    (name: string) => {
      const p = pendingRef.current.get(name)
      if (!p) return
      pendingRef.current.delete(name)
      enqueue(async (key) => {
        const res =
          p.set !== undefined
            ? await post<{ points: number }>(apiUrl, key, { action: 'setPoints', name, value: p.set + p.delta })
            : await post<{ points: number }>(apiUrl, key, { action: 'adjustPoints', name, delta: p.delta })
        // Valor que ficou na planilha (já inclui mudanças de outros admins)
        if (!pendingRef.current.has(name)) {
          setMembers((ms) => ms.map((m) => (m.name === name ? { ...m, points: res.points } : m)))
        }
      })
    },
    [apiUrl, enqueue],
  )

  const queuePoints = (name: string, change: { delta?: number; set?: number }) => {
    const map = pendingRef.current
    const p = map.get(name) ?? { delta: 0 }
    if (change.set !== undefined) {
      p.set = change.set
      p.delta = 0
    }
    p.delta += change.delta ?? 0
    clearTimeout(p.timer)
    p.timer = setTimeout(() => flushPoints(name), POINTS_DEBOUNCE_MS)
    map.set(name, p)
  }

  const canEdit = mode === 'demo' || admin !== null
  const saves = mode === 'live' && admin !== null

  const updateMember = (name: string, patch: Partial<Member>) => {
    membersRef.current = membersRef.current.map((m) => (m.name === name ? { ...m, ...patch } : m))
    setMembers(membersRef.current)
  }

  // Pontos nunca ficam negativos: tirar mais do que a pessoa tem zera
  const adjustPoints = (name: string, delta: number) => {
    if (!canEdit) return
    // Lê do ref (valor mais recente), para cliques rápidos não usarem um valor antigo
    const current = membersRef.current.find((m) => m.name === name)
    if (!current) return
    const next = Math.max(0, current.points + delta)
    if (next === current.points) return
    updateMember(name, { points: next })
    // Se bateu no zero, grava o valor exato (0) em vez da diferença
    if (saves) queuePoints(name, current.points + delta < 0 ? { set: 0 } : { delta })
  }

  const setPoints = (name: string, value: number) => {
    if (!canEdit) return
    const v = Math.max(0, value)
    updateMember(name, { points: v })
    if (saves) queuePoints(name, { set: v })
  }

  const setExclude = (name: string, exclude: boolean) => {
    if (!canEdit) return
    updateMember(name, { exclude })
    if (saves) enqueue((key) => post(apiUrl, key, { action: 'setExclude', name, exclude }).then(() => {}))
  }

  // Visitante pode girar a roleta, mas nada vai para a planilha nem para o histórico
  const addHistory = (name: string, type: RoleType, reroll: boolean) => {
    if (!canEdit) return
    setHistory((h) => [
      { id: crypto.randomUUID(), name, type, reroll, date: new Date().toISOString(), by: admin?.name },
      ...h,
    ])
    if (saves) enqueue((key) => post(apiUrl, key, { action: 'addHistory', name, type, reroll }).then(() => {}))
  }

  // Avisa ao fechar a aba com gravação pendente
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (inFlightRef.current > 0 || pendingRef.current.size > 0) e.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [])

  const store: Store = {
    mode,
    status,
    error,
    title,
    updatedAt,
    saving: inFlight > 0,
    reload,
    admin,
    canEdit,
    login,
    logout,
    members,
    adjustPoints,
    setPoints,
    setExclude,
    history,
    addHistory,
    clearHistory: () => mode === 'demo' && setHistory([]),
    winners: { ...winners, used: winners.used ?? [] },
    setWinner: (type, name) =>
      setWinners((w) => ({
        ...w,
        [type === 'Condutor' ? 'condutor' : 'vip']: name,
        used: [...(w.used ?? []), name],
      })),
    resetRound: () => setWinners({ condutor: null, vip: null, used: [] }),
    toasts,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
  }

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fora do StoreProvider')
  return s
}
