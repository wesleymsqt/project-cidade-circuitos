import { allSessions, eventsOf, type LogEvent, type Session } from './store'

export interface Row {
  participante: string; sessao: string; grupo: string; atribuicao: string; versao: string; idioma: string; fase: string
  resolvida: 0 | 1; testes_ate_resolver: number; segundos_ativos: number; pecas_final: number | ''
  dicas: number; pecas_adicionadas: number; pecas_removidas: number; cabos_ligados: number; cabos_removidos: number
  chaves_mudadas: number; desfazer: number
}

/**
 * Resume os eventos em uma linha por participante e fase, contando só até a
 * primeira solução. Tempo ativo desconta a aba escondida e o tempo fora da fase.
 */
export function summarize(s: Session, events: LogEvent[]): Row[] {
  const rows = new Map<string, Row>()
  let open: { level: string; since: number | null } | null = null
  const stop = (ms: number) => {
    if (open?.since != null) {
      const row = rows.get(open.level)!
      if (!row.resolvida) row.segundos_ativos += (ms - open.since) / 1000
      open.since = null
    }
  }
  for (const e of events) {
    if (e.type === 'level_open' && e.level) {
      stop(e.ms)
      if (!rows.has(e.level)) rows.set(e.level, {
        participante: s.code, sessao: s.id, grupo: s.group, atribuicao: s.assigned, versao: s.appVersion, idioma: s.lang ?? 'pt', fase: e.level,
        resolvida: 0, testes_ate_resolver: 0, segundos_ativos: 0, pecas_final: '', dicas: 0, pecas_adicionadas: 0,
        pecas_removidas: 0, cabos_ligados: 0, cabos_removidos: 0, chaves_mudadas: 0, desfazer: 0,
      })
      open = { level: e.level, since: e.ms }
      continue
    }
    if (e.type === 'level_leave' || e.type === 'session_end') { stop(e.ms); open = null; continue }
    if (e.type === 'hidden') { stop(e.ms); continue }
    if (e.type === 'visible') { if (open && open.since === null) open.since = e.ms; continue }
    const row = e.level ? rows.get(e.level) : undefined
    if (!row || row.resolvida) continue
    if (e.type === 'test') {
      const d = e.data as { ok: boolean; pieces: number }
      row.testes_ate_resolver++
      if (d.ok) { stop(e.ms); row.resolvida = 1; row.pecas_final = d.pieces }
    } else if (e.type === 'hint') row.dicas++
    else if (e.type === 'piece_add') row.pecas_adicionadas++
    else if (e.type === 'piece_remove') row.pecas_removidas++
    else if (e.type === 'wire_add') row.cabos_ligados++
    else if (e.type === 'wire_remove') row.cabos_removidos++
    else if (e.type === 'input_set') row.chaves_mudadas++
    else if (e.type === 'undo') row.desfazer++
  }
  const last = events.at(-1)
  if (last) stop(last.ms)
  return [...rows.values()].map((r) => ({ ...r, segundos_ativos: Math.round(r.segundos_ativos * 10) / 10 }))
}

export function toCsv(rows: Row[]): string {
  if (!rows.length) return ''
  const head = Object.keys(rows[0]) as (keyof Row)[]
  return [head.join(','), ...rows.map((r) => head.map((k) => String(r[k])).join(','))].join('\n')
}

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
export const downloadCsv = () =>
  download(`cidade-circuitos-resumo-${stamp()}.csv`, 'text/csv', toCsv(allSessions().flatMap((s) => summarize(s, eventsOf(s.id)))))
export const downloadJson = () =>
  download(`cidade-circuitos-eventos-${stamp()}.json`, 'application/json', JSON.stringify(allSessions().map((s) => ({ ...s, events: eventsOf(s.id) })), null, 2))
