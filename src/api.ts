// Cliente da API do Apps Script (apps-script/Code.gs).

import type { RoleType } from './data/mock'
import { translate } from './i18n'

export interface ApiData {
  title: string
  members: { name: string; points: number; exclude: boolean }[]
  history: { date: string; name: string; type: string; reroll: boolean; by?: string }[]
  updatedAt: string
}

export class ApiError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

/** URL /exec do Apps Script, definida em VITE_API_URL (.env.local ou variável do Netlify/Vercel). */
export const API_URL = import.meta.env.VITE_API_URL?.trim() || ''

export function isValidApiUrl(url: string) {
  const u = url.trim()
  // Em desenvolvimento aceita também um servidor local de testes
  if (import.meta.env.DEV && /^http:\/\/localhost:\d+/.test(u)) return true
  return /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(u)
}

async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new ApiError(translate('api.http', { status: res.status }))
  let data: { ok: boolean; error?: string; code?: string } & T
  try {
    data = await res.json()
  } catch {
    // Apps Script devolve HTML quando a implantação não está pública ou a URL está errada
    throw new ApiError(translate('api.notJson'))
  }
  if (!data.ok) {
    // Erros conhecidos do servidor são traduzidos pelo código; o resto vem como o servidor mandou
    const msg = data.code === 'UNAUTHORIZED' ? translate('api.unauthorized') : data.error || translate('api.unknown')
    throw new ApiError(msg, data.code)
  }
  return data
}

export async function fetchData(url: string): Promise<ApiData> {
  try {
    return await parse<ApiData>(await fetch(url, { method: 'GET', redirect: 'follow' }))
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError(translate('api.connect'))
  }
}

type Action =
  | { action: 'whoami' }
  | { action: 'adjustPoints'; name: string; delta: number }
  | { action: 'setPoints'; name: string; value: number }
  | { action: 'setExclude'; name: string; exclude: boolean }
  | { action: 'addHistory'; name: string; type: RoleType; reroll: boolean }

export async function post<T = Record<string, unknown>>(url: string, key: string, body: Action): Promise<T> {
  try {
    // text/plain evita o "preflight" de CORS, que o Apps Script não suporta
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...body, key }),
    })
    return await parse<T>(res)
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError(translate('api.saveFail'))
  }
}
