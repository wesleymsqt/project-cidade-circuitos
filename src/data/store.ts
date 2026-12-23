import type { Circuit } from '../engine/circuit'
import { EMPTY } from '../engine/circuit'

/**
 * Tudo fica no navegador. Fora do modo estudo nenhum evento é registrado.
 * Cada participação tem o próprio espaço, para um computador de laboratório
 * não mostrar a um participante o progresso de outro.
 */
export type Group = 'janelas' | 'tabela'
export type Lang = 'pt' | 'en'
/** `lang` não existe em participações anteriores à versão 0.3.0, que só tinha português. */
export interface Session { id: string; code: string; group: Group; lang?: Lang; assigned: 'sorteio' | 'link'; consentAt: string; endedAt?: string; appVersion: string }
export interface LogEvent { seq: number; at: string; ms: number; level: string | null; type: string; data?: unknown }
export interface Solved { pieces: number; at: string }
interface Progress { solved: Record<string, Solved>; circuits: Record<string, Circuit> }

export const APP_VERSION = '0.3.0'
const P = 'cidade-circuitos'
let writeFailed = false
export const storageFailed = () => writeFailed

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${P}:${key}`)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch { return fallback }
}
function set(key: string, value: unknown) {
  try { localStorage.setItem(`${P}:${key}`, JSON.stringify(value)); writeFailed = false } catch { writeFailed = true }
}

export const allSessions = () => get<Session[]>('sessions', [])
export function activeSession(): Session | null {
  const id = get<string | null>('active', null)
  return allSessions().find((s) => s.id === id && !s.endedAt) ?? null
}

const progressKey = () => `progress:${activeSession()?.id ?? 'livre'}`
const progress = () => get<Progress>(progressKey(), { solved: {}, circuits: {} })
export const solvedLevels = () => progress().solved
export const savedCircuit = (level: string) => progress().circuits[level] ?? EMPTY
export function saveCircuit(level: string, c: Circuit) {
  const p = progress()
  set(progressKey(), { ...p, circuits: { ...p.circuits, [level]: c } })
}
export function saveSolved(level: string, pieces: number) {
  const p = progress()
  const old = p.solved[level]
  if (old && old.pieces <= pieces) return
  set(progressKey(), { ...p, solved: { ...p.solved, [level]: { pieces, at: old?.at ?? new Date().toISOString() } } })
}

export const eventsOf = (id: string) => get<LogEvent[]>(`log:${id}`, [])
export function log(type: string, level: string | null = null, data?: unknown) {
  const s = activeSession()
  if (!s) return
  const events = eventsOf(s.id)
  events.push({ seq: events.length + 1, at: new Date().toISOString(), ms: Date.now() - Date.parse(s.consentAt), level, type, data })
  set(`log:${s.id}`, events)
}

export function startSession(code: string, fixed: Group | null, lang: Lang): Session {
  const group = fixed ?? (crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'janelas' : 'tabela')
  const s: Session = { id: crypto.randomUUID(), code, group, lang, assigned: fixed ? 'link' : 'sorteio', consentAt: new Date().toISOString(), appVersion: APP_VERSION }
  set('sessions', [...allSessions(), s])
  set('active', s.id)
  log('session_start', null, { width: innerWidth, height: innerHeight, touch: matchMedia('(pointer: coarse)').matches })
  return s
}
export function endSession() {
  const s = activeSession()
  if (!s) return
  log('session_end')
  set('sessions', allSessions().map((x) => (x.id === s.id ? { ...x, endedAt: new Date().toISOString() } : x)))
  set('active', null)
}
export function deleteStudyData() {
  for (const s of allSessions()) for (const k of ['log', 'progress']) localStorage.removeItem(`${P}:${k}:${s.id}`)
  for (const k of ['sessions', 'active']) localStorage.removeItem(`${P}:${k}`)
}
