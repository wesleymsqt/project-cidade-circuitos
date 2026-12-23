import { expect, it } from 'vitest'
import { summarize, toCsv } from './export'
import type { LogEvent, Session } from './store'

const s: Session = { id: 'x', code: 'P01', group: 'janelas', assigned: 'link', consentAt: '', appVersion: '0' }
const ev = (list: [number, string, unknown?][]): LogEvent[] =>
  list.map(([sec, type, data], i) => ({ seq: i + 1, at: '', ms: sec * 1000, level: 'cofre', type, data }))

it('desconta a aba escondida e para de contar na primeira solução', () => {
  const [row] = summarize(s, ev([
    [0, 'level_open'], [5, 'piece_add'], [10, 'hidden'], [60, 'visible'], [65, 'test', { ok: false, pieces: 1 }],
    [70, 'test', { ok: true, pieces: 2 }], [90, 'hint'], [95, 'test', { ok: true, pieces: 1 }], [100, 'level_leave'],
  ]))
  expect(row).toMatchObject({ segundos_ativos: 20, testes_ate_resolver: 2, pecas_final: 2, resolvida: 1, dicas: 0, pecas_adicionadas: 1 })
})
it('soma visitas separadas à mesma fase', () => {
  const [row] = summarize(s, ev([[0, 'level_open'], [10, 'level_leave'], [100, 'level_open'], [105, 'level_leave']]))
  expect(row).toMatchObject({ segundos_ativos: 15, resolvida: 0, pecas_final: '' })
})
it('gera CSV com cabeçalho', () => {
  expect(toCsv(summarize(s, ev([[0, 'level_open']]))).split('\n')).toHaveLength(2)
  expect(toCsv([])).toBe('')
})
