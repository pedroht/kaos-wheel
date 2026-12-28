import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

export type Lang = 'pt' | 'es' | 'en'
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: 'pt', label: 'PT-BR', name: 'Português' },
  { id: 'es', label: 'ES', name: 'Español' },
  { id: 'en', label: 'EN', name: 'English' },
]
const LOCALES: Record<Lang, string> = { pt: 'pt-BR', es: 'es-ES', en: 'en-US' }

const pt = {
  'nav.roulette': 'Roleta do Kaos',
  'nav.leaderboard': 'Leaderboard',
  'nav.members': 'Membros do Kaos',
  'nav.login': 'Entrar como admin',
  'nav.loginShort': 'Login',
  'lang.label': 'Idioma',
  'account.saving': 'Salvando…',
  'banner.demoTitle': 'Modo demonstração',
  'banner.demo1': ': dados de exemplo, nada é salvo. Defina',
  'banner.demo2': 'para usar a planilha.',
  'banner.readError': 'Não foi possível ler a planilha:',
  'banner.retry': 'Tentar de novo',
  'banner.loading': 'Carregando planilha…',

  'role.Condutor': 'Condutor',
  'role.VIP': 'VIP',
  'common.outOfTrain': 'fora do trem',

  'rl.title': 'Roleta do Kaos',
  'rl.subtitle': '{n} participantes · sorteia um Condutor e um VIP',
  'rl.visitor': 'Você pode girar à vontade, mas só admins salvam o resultado no histórico.',
  'rl.drawing': 'Sorteando {role}…',
  'rl.ready': 'Pronto para girar',
  'rl.spin': 'Rolar',
  'rl.spinning': 'Girando…',
  'rl.winners': 'Ganhadores',
  'rl.history': 'Histórico',
  'rl.namesOnWheel': '{n} nomes na roleta',
  'rl.remaining': '{r} de {n} nomes ainda podem sair nesta rodada',
  'rl.skipped': 'Perderam a vez',
  'rl.again': 'Rolar novamente',
  'rl.empty': 'Nenhuma rolagem ainda.',
  'rl.by': 'por {name}',
  'rl.clear': 'Limpar histórico (demo)',

  'lb.title': 'Leaderboard',
  'lb.desc1': 'Os {n} primeiros com mais pontos (sem contar quem está fora do trem) são os',
  'lb.chosen': 'escolhidos da semana',
  'lb.desc2': ', em pares: 1º Condutor, 2º VIP, 3º Condutor, e assim por diante.',
  'lb.name': 'Nome',
  'lb.points': 'Pontos',
  'lb.empty': 'Nenhum membro.',
  'lb.footer': '{c} escolhidos · {n} membros',

  'mem.title': 'Membros do Kaos',
  'mem.count': '{n} membros',
  'mem.clickToEdit': 'clique em um nome para editar os pontos',
  'mem.adminOnly': 'só admins editam pontos',
  'mem.login': 'entrar',
  'mem.search': 'Buscar membro…',
  'mem.notFound': 'Ninguém encontrado.',
  'mem.close': 'Fechar',
  'mem.points': 'pontos',
  'mem.zeroHint': 'Remover mais do que a pessoa tem deixa em 0.',
  'mem.nightTrain': 'Trem da noite',
  'mem.inTrain': 'No trem',
  'mem.outTrain': 'Fora do trem',
  'mem.value': 'Valor',
  'mem.add': 'Adicionar',
  'mem.remove': 'Remover',
  'mem.confirmZero': 'Zerar os pontos de {name}?',
  'mem.removeAll': 'Remover todos os pontos',

  'adm.title': 'Admin',
  'adm.desc': 'Admins podem girar a roleta salvando no histórico e alterar os pontos dos membros.',
  'adm.access': 'Acesso de admin',
  'adm.loggedAs': 'Você está como',
  'adm.logout': 'Sair',
  'adm.keyPh': 'Sua chave de admin',
  'adm.checking': 'Verificando…',
  'adm.login': 'Entrar',
  'adm.keyHint': 'A chave fica salva só neste navegador. Peça a sua para quem cuida da planilha.',
  'adm.noSheet': 'O site está sem planilha configurada (variável VITE_API_URL), então não é possível entrar.',
  'adm.reading': 'Lendo planilha…',
  'adm.status': '{title}: {m} membros, {h} rolagens',
  'adm.updated': ' · atualizado às {time}',
  'adm.reload': 'Recarregar',

  'api.http': 'Erro {status} ao falar com a planilha.',
  'api.notJson': 'A URL do Apps Script não respondeu JSON. Confira se a implantação está como "Qualquer pessoa".',
  'api.unknown': 'Erro desconhecido.',
  'api.connect': 'Não foi possível conectar à planilha. Confira a URL do Apps Script.',
  'api.saveFail': 'Falha de conexão ao salvar na planilha.',
  'api.unauthorized': 'Chave de admin inválida.',
  'toast.welcome': 'Bem-vindo, {name}!',
}

export type Key = keyof typeof pt

const es: Record<Key, string> = {
  'nav.roulette': 'Ruleta del Kaos',
  'nav.leaderboard': 'Clasificación',
  'nav.members': 'Miembros del Kaos',
  'nav.login': 'Entrar como admin',
  'nav.loginShort': 'Login',
  'lang.label': 'Idioma',
  'account.saving': 'Guardando…',
  'banner.demoTitle': 'Modo demostración',
  'banner.demo1': ': datos de ejemplo, no se guarda nada. Define',
  'banner.demo2': 'para usar la hoja de cálculo.',
  'banner.readError': 'No se pudo leer la hoja de cálculo:',
  'banner.retry': 'Reintentar',
  'banner.loading': 'Cargando hoja de cálculo…',

  'role.Condutor': 'Conductor',
  'role.VIP': 'VIP',
  'common.outOfTrain': 'fuera del tren',

  'rl.title': 'Ruleta del Kaos',
  'rl.subtitle': '{n} participantes · sortea un Conductor y un VIP',
  'rl.visitor': 'Puedes girar cuanto quieras, pero solo los admins guardan el resultado en el historial.',
  'rl.drawing': 'Sorteando {role}…',
  'rl.ready': 'Listo para girar',
  'rl.spin': 'Girar',
  'rl.spinning': 'Girando…',
  'rl.winners': 'Ganadores',
  'rl.history': 'Historial',
  'rl.namesOnWheel': '{n} nombres en la ruleta',
  'rl.remaining': '{r} de {n} nombres aún pueden salir en esta ronda',
  'rl.skipped': 'Perdieron el turno',
  'rl.again': 'Girar de nuevo',
  'rl.empty': 'Aún no hay tiradas.',
  'rl.by': 'por {name}',
  'rl.clear': 'Borrar historial (demo)',

  'lb.title': 'Clasificación',
  'lb.desc1': 'Los {n} primeros con más puntos (sin contar a quien está fuera del tren) son los',
  'lb.chosen': 'elegidos de la semana',
  'lb.desc2': ', en pares: 1.º Conductor, 2.º VIP, 3.º Conductor, y así sucesivamente.',
  'lb.name': 'Nombre',
  'lb.points': 'Puntos',
  'lb.empty': 'Ningún miembro.',
  'lb.footer': '{c} elegidos · {n} miembros',

  'mem.title': 'Miembros del Kaos',
  'mem.count': '{n} miembros',
  'mem.clickToEdit': 'haz clic en un nombre para editar los puntos',
  'mem.adminOnly': 'solo los admins editan puntos',
  'mem.login': 'entrar',
  'mem.search': 'Buscar miembro…',
  'mem.notFound': 'No se encontró a nadie.',
  'mem.close': 'Cerrar',
  'mem.points': 'puntos',
  'mem.zeroHint': 'Quitar más de lo que tiene la persona deja en 0.',
  'mem.nightTrain': 'Tren de la noche',
  'mem.inTrain': 'En el tren',
  'mem.outTrain': 'Fuera del tren',
  'mem.value': 'Valor',
  'mem.add': 'Añadir',
  'mem.remove': 'Quitar',
  'mem.confirmZero': '¿Poner a cero los puntos de {name}?',
  'mem.removeAll': 'Quitar todos los puntos',

  'adm.title': 'Admin',
  'adm.desc': 'Los admins pueden girar la ruleta guardando en el historial y cambiar los puntos de los miembros.',
  'adm.access': 'Acceso de admin',
  'adm.loggedAs': 'Has entrado como',
  'adm.logout': 'Salir',
  'adm.keyPh': 'Tu clave de admin',
  'adm.checking': 'Verificando…',
  'adm.login': 'Entrar',
  'adm.keyHint': 'La clave se guarda solo en este navegador. Pide la tuya a quien administra la hoja.',
  'adm.noSheet': 'El sitio no tiene hoja configurada (variable VITE_API_URL), así que no se puede entrar.',
  'adm.reading': 'Leyendo hoja de cálculo…',
  'adm.status': '{title}: {m} miembros, {h} tiradas',
  'adm.updated': ' · actualizado a las {time}',
  'adm.reload': 'Recargar',

  'api.http': 'Error {status} al comunicarse con la hoja de cálculo.',
  'api.notJson': 'La URL de Apps Script no respondió JSON. Revisa que la implementación esté como "Cualquier persona".',
  'api.unknown': 'Error desconocido.',
  'api.connect': 'No se pudo conectar con la hoja. Revisa la URL de Apps Script.',
  'api.saveFail': 'Fallo de conexión al guardar en la hoja.',
  'api.unauthorized': 'Clave de admin inválida.',
  'toast.welcome': '¡Bienvenido, {name}!',
}

const en: Record<Key, string> = {
  'nav.roulette': 'Kaos Wheel',
  'nav.leaderboard': 'Leaderboard',
  'nav.members': 'Kaos Members',
  'nav.login': 'Admin login',
  'nav.loginShort': 'Login',
  'lang.label': 'Language',
  'account.saving': 'Saving…',
  'banner.demoTitle': 'Demo mode',
  'banner.demo1': ': sample data, nothing is saved. Set',
  'banner.demo2': 'to use the spreadsheet.',
  'banner.readError': "Couldn't read the spreadsheet:",
  'banner.retry': 'Try again',
  'banner.loading': 'Loading spreadsheet…',

  'role.Condutor': 'Conductor',
  'role.VIP': 'VIP',
  'common.outOfTrain': 'out of train',

  'rl.title': 'Kaos Wheel',
  'rl.subtitle': '{n} players · draws a Conductor and a VIP',
  'rl.visitor': 'You can spin as much as you like, but only admins save the result to the history.',
  'rl.drawing': 'Drawing {role}…',
  'rl.ready': 'Ready to spin',
  'rl.spin': 'Spin',
  'rl.spinning': 'Spinning…',
  'rl.winners': 'Winners',
  'rl.history': 'History',
  'rl.namesOnWheel': '{n} names on the wheel',
  'rl.remaining': '{r} of {n} names can still come up this round',
  'rl.skipped': 'Lost their turn',
  'rl.again': 'Spin again',
  'rl.empty': 'No spins yet.',
  'rl.by': 'by {name}',
  'rl.clear': 'Clear history (demo)',

  'lb.title': 'Leaderboard',
  'lb.desc1': 'The top {n} by points (not counting anyone out of the train) are the',
  'lb.chosen': 'picks of the week',
  'lb.desc2': ', in pairs: 1st Conductor, 2nd VIP, 3rd Conductor, and so on.',
  'lb.name': 'Name',
  'lb.points': 'Points',
  'lb.empty': 'No members.',
  'lb.footer': '{c} picked · {n} members',

  'mem.title': 'Kaos Members',
  'mem.count': '{n} members',
  'mem.clickToEdit': 'click a name to edit points',
  'mem.adminOnly': 'only admins can edit points',
  'mem.login': 'log in',
  'mem.search': 'Search member…',
  'mem.notFound': 'No one found.',
  'mem.close': 'Close',
  'mem.points': 'points',
  'mem.zeroHint': 'Removing more than they have sets it to 0.',
  'mem.nightTrain': 'Evening train',
  'mem.inTrain': 'In train',
  'mem.outTrain': 'Out of train',
  'mem.value': 'Value',
  'mem.add': 'Add',
  'mem.remove': 'Remove',
  'mem.confirmZero': "Reset {name}'s points to zero?",
  'mem.removeAll': 'Remove all points',

  'adm.title': 'Admin',
  'adm.desc': "Admins can spin the wheel saving to the history and change members' points.",
  'adm.access': 'Admin access',
  'adm.loggedAs': "You're logged in as",
  'adm.logout': 'Log out',
  'adm.keyPh': 'Your admin key',
  'adm.checking': 'Checking…',
  'adm.login': 'Log in',
  'adm.keyHint': 'The key is stored only in this browser. Ask whoever manages the spreadsheet for yours.',
  'adm.noSheet': 'The site has no spreadsheet configured (VITE_API_URL variable), so you cannot log in.',
  'adm.reading': 'Reading spreadsheet…',
  'adm.status': '{title}: {m} members, {h} spins',
  'adm.updated': ' · updated at {time}',
  'adm.reload': 'Reload',

  'api.http': 'Error {status} talking to the spreadsheet.',
  'api.notJson': 'The Apps Script URL did not return JSON. Check that the deployment access is set to "Anyone".',
  'api.unknown': 'Unknown error.',
  'api.connect': "Couldn't connect to the spreadsheet. Check the Apps Script URL.",
  'api.saveFail': 'Connection failed while saving to the spreadsheet.',
  'api.unauthorized': 'Invalid admin key.',
  'toast.welcome': 'Welcome, {name}!',
}

const DICTS: Record<Lang, Record<Key, string>> = { pt, es, en }
const STORAGE_KEY = 'kaos.lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'pt' || saved === 'es' || saved === 'en') return saved
  } catch { /* localStorage indisponível */ }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'pt').toLowerCase()
  if (nav.startsWith('es')) return 'es'
  if (nav.startsWith('en')) return 'en'
  return 'pt'
}

// Idioma atual também fora do React (mensagens de erro do api.ts e avisos do store)
let current: Lang = initialLang()

export type Vars = Record<string, string | number>

export function translate(key: Key, vars?: Vars, lang: Lang = current): string {
  let text = DICTS[lang][key] ?? pt[key]
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split('{' + k + '}').join(String(v))
  return text
}

interface I18n {
  lang: Lang
  locale: string
  setLang: (l: Lang) => void
  t: (key: Key, vars?: Vars) => string
}

const Ctx = createContext<I18n | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current)

  const setLang = useCallback((l: Lang) => {
    current = l
    setLangState(l)
    try { localStorage.setItem(STORAGE_KEY, l) } catch { /* ignora */ }
  }, [])

  useEffect(() => {
    document.documentElement.lang = LOCALES[lang]
    document.title = translate('nav.roulette', undefined, lang)
  }, [lang])

  const value = useMemo<I18n>(
    () => ({ lang, locale: LOCALES[lang], setLang, t: (key, vars) => translate(key, vars, lang) }),
    [lang, setLang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n fora do LangProvider')
  return v
}

/**
 * Bandeiras em SVG (emojis de bandeira não aparecem no Windows).
 * Desenhos simplificados para ficarem legíveis em tamanho pequeno.
 */
function Flag({ lang }: { lang: Lang }) {
  const common = { className: 'flag', viewBox: '0 0 30 20', 'aria-hidden': true } as const
  if (lang === 'pt')
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#009c3b" />
        <path d="M15 2.5 27 10 15 17.5 3 10Z" fill="#ffdf00" />
        <circle cx="15" cy="10" r="4.6" fill="#002776" />
        <path d="M10.6 9.1c3-.9 6.1-.6 8.8.9" stroke="#fff" strokeWidth="0.9" fill="none" />
      </svg>
    )
  if (lang === 'es')
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#aa151b" />
        <rect y="5" width="30" height="10" fill="#f1bf00" />
      </svg>
    )
  // Inglês: bandeira dos EUA simplificada (7 faixas)
  return (
    <svg {...common}>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} y={(i * 20) / 7} width="30" height={20 / 7} fill="#b22234" />
      ))}
      <rect width="13" height={(20 / 7) * 4} fill="#3c3b6e" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <circle key={r + '-' + c} cx={2 + c * 3 + (r % 2) * 1.5} cy={2 + r * 3.4} r="0.6" fill="#fff" />
        )),
      )}
    </svg>
  )
}

/**
 * Seletor de idioma em dropdown: mostra só a bandeira escolhida.
 * A escolha fica salva no navegador (localStorage).
 */
export function LangSwitcher() {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const currentName = LANGS.find((l) => l.id === lang)?.name ?? ''

  // Fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function choose(l: Lang) {
    setLang(l)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="lang-dd" ref={rootRef}>
      <button
        ref={triggerRef}
        className={'lang-trigger' + (open ? ' open' : '')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('lang.label')}: ${currentName}`}
        title={currentName}
        onClick={() => setOpen((o) => !o)}
      >
        <Flag lang={lang} />
        <span className="chev" aria-hidden="true" />
      </button>
      {open && (
        <div className="lang-menu" role="menu" aria-label={t('lang.label')}>
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="menuitemradio"
              aria-checked={lang === l.id}
              className={lang === l.id ? 'on' : ''}
              lang={LOCALES[l.id]}
              autoFocus={lang === l.id}
              onClick={() => choose(l.id)}
            >
              <Flag lang={l.id} />
              <span>{l.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
