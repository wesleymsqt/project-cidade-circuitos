import { GATES, type Bit, type Kind } from './gates'

/** Porta de um nó: "nó:índice". Chaves são in0, in1...; prédios são out0, out1... */
export type Port = string
/** x e y vão de 0 a 1, para o circuito se adaptar a qualquer tela. */
export interface Node { id: string; kind: Kind; x: number; y: number }
export interface Wire { from: Port; to: Port }
export interface Circuit { nodes: Node[]; wires: Wire[] }
export type Signal = Bit | null

export const EMPTY: Circuit = { nodes: [], wires: [] }
export const nodeOf = (p: Port) => p.split(':')[0]
export const portIndex = (p: Port) => Number(p.split(':')[1])

/** Bits de uma linha da tabela-verdade. A primeira entrada é o bit mais significativo. */
export const rowBits = (row: number, n: number): Bit[] =>
  Array.from({ length: n }, (_, i) => ((row >> (n - 1 - i)) & 1) as Bit)
export const bitsRow = (bits: Bit[]) => bits.reduce<number>((acc, b) => acc * 2 + b, 0)

/**
 * Simula o circuito. `into` lê o sinal que chega a uma entrada e `outOf` o que sai de uma saída
 * (as duas numerações são independentes: n0:0 existe dos dois lados).
 * `null` significa que falta cabo em algum ponto antes.
 */
export function evaluate(c: Circuit, inputs: Bit[]) {
  const nodes = new Map(c.nodes.map((n) => [n.id, n]))
  const source = new Map(c.wires.map((w) => [w.to, w.from]))
  const done = new Map<string, Signal[]>()
  const visiting = new Set<string>()

  const outputsOf = (id: string): Signal[] => {
    const input = /^in(\d+)$/.exec(id)
    if (input) return [inputs[Number(input[1])] ?? null]
    const cached = done.get(id)
    if (cached) return cached
    const node = nodes.get(id)
    if (!node || visiting.has(id)) return []
    visiting.add(id)
    const gate = GATES[node.kind]
    const args = gate.ins.map((_, i) => read(`${id}:${i}`))
    visiting.delete(id)
    const out: Signal[] = args.includes(null) ? gate.outs.map(() => null) : gate.fn(...(args as Bit[]))
    done.set(id, out)
    return out
  }
  const outOf = (port: Port): Signal => outputsOf(nodeOf(port))[portIndex(port)] ?? null
  const read = (to: Port): Signal => {
    const from = source.get(to)
    return from ? outOf(from) : null
  }
  return { into: read, outOf }
}

function reaches(c: Circuit, start: string, goal: string): boolean {
  const seen = new Set<string>()
  const stack = [start]
  while (stack.length) {
    const id = stack.pop()!
    if (id === goal) return true
    if (seen.has(id)) continue
    seen.add(id)
    for (const w of c.wires) if (nodeOf(w.from) === id) stack.push(nodeOf(w.to))
  }
  return false
}

/** Liga um cabo. Cada entrada aceita um só, então o novo substitui o antigo. `null` se fecharia um ciclo. */
export function connect(c: Circuit, from: Port, to: Port): Circuit | null {
  if (reaches(c, nodeOf(to), nodeOf(from))) return null
  return { ...c, wires: [...c.wires.filter((w) => w.to !== to), { from, to }] }
}

export function removeNode(c: Circuit, id: string): Circuit {
  return {
    nodes: c.nodes.filter((n) => n.id !== id),
    wires: c.wires.filter((w) => nodeOf(w.from) !== id && nodeOf(w.to) !== id),
  }
}

export interface Report {
  ok: boolean
  /** got[saída][linha] */
  got: Signal[][]
  wrong: number
  /** Saídas que não recebem sinal por falta de cabo. */
  dead: number[]
}

export function verify(c: Circuit, inputs: number, target: Bit[][]): Report {
  const got: Signal[][] = target.map(() => [])
  for (let row = 0; row < 2 ** inputs; row++) {
    const { into } = evaluate(c, rowBits(row, inputs))
    target.forEach((_, o) => got[o].push(into(`out${o}:0`)))
  }
  let wrong = 0
  target.forEach((col, o) => col.forEach((v, r) => { if (got[o][r] !== v) wrong++ }))
  const dead = got.flatMap((col, o) => (col[0] === null ? [o] : []))
  return { ok: wrong === 0, got, wrong, dead }
}
