import { describe, expect, it } from 'vitest'
import { connect, evaluate, removeNode, verify, type Circuit } from './circuit'
import type { Kind } from './gates'
import { GATES } from './gates'
import { DISTRICTS, LEVELS } from './levels'
import { DISTRICTS_EN, GATES_EN, LEVELS_EN } from './levels.en'

/** Solução de referência: peças na ordem e cabos "origem>destino" com peças numeradas n0, n1... */
const SOLUTIONS: Record<string, [Kind[], string]> = {
  portaria: [[], 'in0>out0'],
  poste: [['NOT'], 'in0>n0 n0>out0'],
  cofre: [['AND'], 'in0>n0 in1>n0:1 n0>out0'],
  campainha: [['OR'], 'in0>n0 in1>n0:1 n0>out0'],
  elevador: [['NOT', 'AND'], 'in1>n0 in0>n1 n0>n1:1 n1>out0'],
  chuveiros: [['AND', 'NOT'], 'in0>n0 in1>n0:1 n0>n1 n1>out0'],
  vigia: [['OR', 'NOT'], 'in0>n0 in1>n0:1 n0>n1 n1>out0'],
  farmacia: [['OR', 'AND'], 'in0>n0 in1>n0:1 n0>n1 in2>n1:1 n1>out0'],
  escada: [['OR', 'AND', 'NOT', 'AND'], 'in0>n0 in1>n0:1 in0>n1 in1>n1:1 n1>n2 n0>n3 n2>n3:1 n3>out0'],
  gemeos: [['XOR', 'NOT'], 'in0>n0 in1>n0:1 n0>n1 n1>out0'],
  votacao: [['AND', 'OR', 'AND', 'OR'], 'in0>n0 in1>n0:1 in0>n1 in1>n1:1 n1>n2 in2>n2:1 n0>n3 n2>n3:1 n3>out0'],
  radio: [['NOT', 'AND', 'AND', 'OR'], 'in2>n0 in0>n1 n0>n1:1 in1>n2 in2>n2:1 n1>n3 n2>n3:1 n3>out0'],
  'meio-somador': [['AND', 'XOR'], 'in0>n0 in1>n0:1 in0>n1 in1>n1:1 n0>out0 n1>out1'],
  somador: [['HALF', 'HALF', 'OR'], 'in0>n0 in1>n0:1 n0:1>n1 in2>n1:1 n0:0>n2 n1:0>n2:1 n2>out0 n1:1>out1'],
  'dois-digitos': [['HALF', 'FULL'], 'in1>n0 in3>n0:1 in0>n1 in2>n1:1 n0:0>n1:2 n1:0>out0 n1:1>out1 n0:1>out2'],
  central: [['AND', 'OR', 'XOR', 'NOT', 'MUX', 'MUX', 'MUX'],
    'in0>n0 in1>n0:1 in0>n1 in1>n1:1 in0>n2 in1>n2:1 in0>n3 n0>n4 n1>n4:1 in3>n4:2 n2>n5 n3>n5:1 in3>n5:2 n4>n6 n5>n6:1 in2>n6:2 n6>out0'],
}
const full = (p: string) => (p.includes(':') ? p : `${p}:0`)
function build([kinds, cables]: [Kind[], string]): Circuit {
  let c: Circuit = { nodes: kinds.map((kind, i) => ({ id: `n${i}`, kind, x: 0, y: 0 })), wires: [] }
  for (const w of cables.split(' ')) {
    const [from, to] = w.split('>').map(full)
    const next = connect(c, from, to)
    if (!next) throw new Error(`ciclo em ${w}`)
    c = next
  }
  return c
}

describe('fases', () => {
  it('têm ids únicos', () => expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length))
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s tem solução com as peças oferecidas', (id, level) => {
    const s = SOLUTIONS[id]
    expect(s[0].length).toBe(level.par)
    expect(s[0].every((k) => level.pieces.includes(k))).toBe(true)
    expect(verify(build(s), level.inputs.length, level.target)).toMatchObject({ ok: true, wrong: 0, dead: [] })
  })
  it('não são resolvidas por um circuito vazio', () => {
    for (const l of LEVELS) expect(verify({ nodes: [], wires: [] }, l.inputs.length, l.target).ok).toBe(false)
  })
})

it('textos das fases valem para os dois grupos do estudo', () => {
  for (const l of LEVELS) expect([l.story, l.learned, ...l.hints].join(' ')).not.toMatch(/janela (?!abrir)\d|tabela/i)
})

describe('inglês', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s está traduzida por inteiro', (id, l) => {
    const e = LEVELS_EN[id]
    expect([e.means.length, e.hints.length]).toEqual([l.inputs.length, l.hints.length])
    const all = [e.title, e.story, e.learned, e.formula, ...e.means, ...e.hints]
    expect(all.every((s) => s.trim())).toBe(true)
    expect(all.join(' ')).not.toMatch(/[ãõçáéíóúâêô]|\bV\b/i)
    // Mesma regra do português: nada que favoreça um dos grupos do estudo.
    expect([e.story, e.learned, ...e.hints].join(' ')).not.toMatch(/window \d|\btable\b|\brows?\b/i)
  })
  it('cobre bairros e peças, sem sobras', () => {
    expect(Object.keys(LEVELS_EN)).toEqual(LEVELS.map((l) => l.id))
    expect(Object.keys(DISTRICTS_EN)).toEqual(DISTRICTS.map((d) => d.id))
    expect(Object.keys(GATES_EN)).toEqual(Object.keys(GATES))
  })
})

describe('circuito', () => {
  it('recusa ciclos, inclusive de uma peça nela mesma', () => {
    const c = build([['NOT', 'NOT'], 'n0>n1'])
    expect(connect(c, 'n1:0', 'n0:0')).toBeNull()
    expect(connect(c, 'n0:0', 'n0:0')).toBeNull()
  })
  it('substitui o cabo que já estava na entrada', () => {
    const c = connect(build([['NOT'], 'in0>n0']), 'in1:0', 'n0:0')!
    expect(c.wires).toEqual([{ from: 'in1:0', to: 'n0:0' }])
  })
  it('não inventa sinal quando falta cabo', () => {
    const c = build([['NOT'], 'n0>out0'])
    expect(evaluate(c, [0]).into('out0:0')).toBeNull()
  })
  it('não confunde a entrada com a saída de mesmo número', () => {
    const e = evaluate(build(SOLUTIONS.poste), [1])
    expect([e.into('n0:0'), e.outOf('n0:0')]).toEqual([1, 0])
  })
  it('remove os cabos junto com a peça', () => {
    expect(removeNode(build(SOLUTIONS.poste), 'n0')).toEqual({ nodes: [], wires: [] })
  })
})
