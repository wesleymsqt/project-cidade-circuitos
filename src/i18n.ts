import { activeSession, type Lang } from './data/store'
import { GATES, type Kind } from './engine/gates'
import type { District, Level } from './engine/levels'
import { DISTRICTS_EN, GATES_EN, LEVELS_EN, PIN_EN } from './engine/levels.en'

const KEY = 'cidade-circuitos:lang'
const valid = (v: string | null): Lang | null => (v === 'pt' || v === 'en' ? v : null)
const save = (l: Lang) => { try { localStorage.setItem(KEY, l) } catch { /* sem armazenamento, vale só nesta visita */ } }

/** Ordem: participação em andamento, `?lang=` no endereço, escolha anterior, idioma do navegador. */
function initial(): Lang {
  const session = activeSession()
  if (session) return session.lang ?? 'pt'
  const asked = valid(new URLSearchParams(location.search).get('lang'))
  if (asked) { save(asked); return asked }
  let saved: Lang | null = null
  try { saved = valid(localStorage.getItem(KEY)) } catch { /* segue para o navegador */ }
  return saved ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en')
}

let current = initial()
const listeners = new Set<() => void>()
const apply = () => { document.documentElement.lang = current === 'pt' ? 'pt-BR' : 'en' }
apply()

export const lang = () => current
export const onLang = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export function setLang(l: Lang) {
  // Durante uma participação o idioma é fixo, para não mudar no meio da coleta.
  if (activeSession() || l === current) return
  current = l
  save(l); apply()
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) { url.searchParams.delete('lang'); history.replaceState(null, '', url) }
  listeners.forEach((f) => f())
}

/** Escolhe o texto do idioma atual. As duas versões ficam lado a lado no código. */
export const t = (pt: string, en: string) => (current === 'pt' ? pt : en)

export const pinName = (id: string) => (current === 'en' ? PIN_EN[id] ?? id : id)
export const gateText = (k: Kind) => (current === 'en' ? GATES_EN[k] : GATES[k])
export const districtText = (d: District) => (current === 'en' ? DISTRICTS_EN[d.id] : d)

const english = new Map<Level, Level>()
/** A mesma fase com os textos no idioma atual. Devolve sempre o mesmo objeto para a mesma fase. */
export function levelText(l: Level): Level {
  if (current === 'pt') return l
  let e = english.get(l)
  if (!e) {
    const { means, ...text } = LEVELS_EN[l.id]
    e = { ...l, ...text, inputs: l.inputs.map((x, i) => ({ ...x, means: means[i] })), outputs: l.outputs.map((o) => PIN_EN[o] ?? o) }
    english.set(l, e)
  }
  return e
}
