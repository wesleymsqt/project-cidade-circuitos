import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { GATES, type Bit } from '../engine/gates'
import { evaluate, type Circuit, type Node, type Port } from '../engine/circuit'
import type { Level } from '../engine/levels'
import { GateShape, gateWidth, portOffset } from './GateShape'

export type Selection = { node: string } | { wire: Port } | null
type Side = 'in' | 'out'
interface P { key: Port; side: Side; x: number; y: number; label: string }
type Drag =
  | { type: 'wire'; port: P; x: number; y: number; sx: number; sy: number; moved: boolean }
  | { type: 'node'; id: string; dx: number; dy: number; x: number; y: number; sx: number; sy: number; moved: boolean }

interface Props {
  level: Level
  circuit: Circuit
  inputs: Bit[]
  selection: Selection
  onSelect: (s: Selection) => void
  onToggle: (i: number) => void
  onConnect: (from: Port, to: Port) => void
  onMove: (id: string, x: number, y: number) => void
  onDelete: () => void
}

const SNAP = 36
/** Faixa livre para peças, sem encostar nos pontos dos prédios e das chaves. */
export const TOP = 92, BOTTOM = 142
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const cable = (x1: number, y1: number, x2: number, y2: number) => {
  const d = Math.max(28, Math.abs(y1 - y2) * 0.5)
  return `M${x1} ${y1}C${x1} ${y1 - d} ${x2} ${y2 + d} ${x2} ${y2}`
}

export function Board({ level, circuit, inputs, selection, onSelect, onToggle, onConnect, onMove, onDelete }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 800, h: 420 })
  const [drag, setDrag] = useState<Drag | null>(null)
  const [pending, setPending] = useState<P | null>(null)

  useLayoutEffect(() => {
    const el = svg.current!
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = size
  const place = (n: Node) => {
    const half = gateWidth(n.kind) / 2 + 4
    const moving = drag?.type === 'node' && drag.id === n.id ? drag : null
    return { x: clamp(moving ? moving.x : n.x * w, half, w - half), y: clamp(moving ? moving.y : n.y * h, TOP, h - BOTTOM) }
  }
  const spread = (i: number, n: number) => ((i + 0.5) / n) * w

  const ports: P[] = [
    ...level.inputs.map((inp, i): P => ({ key: `in${i}:0`, side: 'out', x: spread(i, level.inputs.length), y: h - 70, label: `chave ${inp.id}` })),
    ...level.outputs.map((o, i): P => ({ key: `out${i}:0`, side: 'in', x: spread(i, level.outputs.length), y: 22, label: `prédio ${o}` })),
    ...circuit.nodes.flatMap((n, k) => {
      const c = place(n)
      const g = GATES[n.kind]
      const mk = (side: Side) => (name: string, i: number): P => {
        const o = portOffset(n.kind, side, i)
        return { key: `${n.id}:${i}`, side, x: c.x + o.x, y: c.y + o.y, label: `${side === 'in' ? 'entrada' : 'saída'} ${name} da peça ${k + 1}, ${g.label}` }
      }
      return [...g.ins.map(mk('in')), ...g.outs.map(mk('out'))]
    }),
  ]
  const find = (key: Port, side: Side) => ports.find((p) => p.key === key && p.side === side)
  const signal = evaluate(circuit, inputs)

  const join = (a: P, b: P) => {
    setPending(null)
    if (a.side === b.side) return
    const [from, to] = a.side === 'out' ? [a, b] : [b, a]
    onConnect(from.key, to.key)
  }
  const tapPort = (p: P) => {
    onSelect(null)
    if (pending && pending.side !== p.side) join(pending, p)
    else setPending(pending?.key === p.key && pending.side === p.side ? null : p)
  }
  const nearest = (from: P, x: number, y: number) =>
    ports.filter((p) => p.side !== from.side)
      .map((p) => ({ p, d: Math.hypot(p.x - x, p.y - y) }))
      .filter((c) => c.d < SNAP).sort((a, b) => a.d - b.d)[0]?.p

  const local = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const down = (e: PointerEvent, start: (p: { x: number; y: number }) => Drag) => {
    if (e.button !== 0) return
    e.stopPropagation()
    svg.current!.setPointerCapture(e.pointerId)
    setDrag(start(local(e)))
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const p = local(e)
    const moved = drag.moved || Math.hypot(p.x - drag.sx, p.y - drag.sy) > 5
    setDrag(drag.type === 'wire' ? { ...drag, ...p, moved } : { ...drag, x: p.x - drag.dx, y: p.y - drag.dy, moved })
  }
  const up = () => {
    if (!drag) return
    if (drag.type === 'wire') {
      if (!drag.moved) tapPort(drag.port)
      else {
        const end = nearest(drag.port, drag.x, drag.y)
        if (end) join(drag.port, end)
        else setPending(null)
      }
    } else {
      setPending(null)
      onSelect({ node: drag.id })
      if (drag.moved) {
        const n = circuit.nodes.find((x) => x.id === drag.id)
        if (n) { const c = place(n); onMove(n.id, c.x / w, c.y / h) }
      }
    }
    setDrag(null)
  }
  const press = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); fn() }
  }
  const nodeKey = (e: KeyboardEvent, n: Node) => {
    const s = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
    if (!s) return
    e.preventDefault()
    const c = place(n)
    const half = gateWidth(n.kind) / 2 + 4
    onMove(n.id, clamp(c.x + s[0], half, w - half) / w, clamp(c.y + s[1], TOP, h - BOTTOM) / h)
  }

  const from = drag?.type === 'wire' && drag.moved ? drag.port : null
  const target = from && drag?.type === 'wire' ? nearest(from, drag.x, drag.y) : null
  const active = from ?? pending

  return (
    <svg ref={svg} className="board" onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
      onPointerDown={() => { setPending(null); onSelect(null) }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { setPending(null); onSelect(null) }
        if ((e.key === 'Delete' || e.key === 'Backspace') && selection) { e.preventDefault(); onDelete() }
      }}
      role="group" aria-label="Subsolo: área de montagem do circuito">
      <g aria-hidden="true">
        <path d={`M0 ${h * 0.36}Q${w * 0.25} ${h * 0.3} ${w * 0.5} ${h * 0.37}T${w} ${h * 0.34}V${h}H0Z`} fill="#3A2536" />
        <path d={`M0 ${h * 0.74}Q${w * 0.3} ${h * 0.8} ${w * 0.6} ${h * 0.73}T${w} ${h * 0.76}V${h}H0Z`} fill="#2C1C2C" />
      </g>

      {circuit.wires.map((wire) => {
        const a = find(wire.from, 'out'), b = find(wire.to, 'in')
        if (!a || !b) return null
        const s = signal.outOf(wire.from)
        const sel = selection && 'wire' in selection && selection.wire === wire.to
        const d = cable(a.x, a.y, b.x, b.y)
        const pick = () => { setPending(null); onSelect({ wire: wire.to }) }
        return (
          <g key={wire.to} className={`wire ${s === 1 ? 'on' : s === null ? 'dead' : ''} ${sel ? 'sel' : ''}`} tabIndex={0} role="button"
            aria-label={`Cabo de ${a.label} até ${b.label}, ${s === 1 ? 'ligado' : s === 0 ? 'desligado' : 'sem sinal'}`}
            onPointerDown={(e) => { e.stopPropagation(); pick() }} onKeyDown={press(pick)}>
            <path d={d} className="hit" /><path d={d} className="case" /><path d={d} className="core" />
          </g>
        )
      })}

      {level.outputs.map((o, i) => {
        const x = spread(i, level.outputs.length)
        return <g key={o} className={`meter ${signal.into(`out${i}:0`) === 1 ? 'on' : ''}`}><path d={`M${x} 22V0`} /><text x={x + 16} y={19}>{o}</text></g>
      })}

      {level.inputs.map((inp, i) => {
        const x = spread(i, level.inputs.length), on = inputs[i] === 1
        return (
          <g key={inp.id} className={`switch ${on ? 'on' : ''}`} transform={`translate(${x} ${h - 32})`} role="switch" aria-checked={on} tabIndex={0}
            aria-label={`Chave ${inp.id}, ${inp.means}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onToggle(i)} onKeyDown={press(() => onToggle(i))}>
            <path className="lead" d="M0 -38V-18" />
            <rect className="plate-bg" x="-34" y="-22" width="68" height="44" rx="6" />
            <rect className="slot" x="0" y="-15" width="24" height="30" rx="4" />
            <rect className="lever" x="3" y={on ? -12 : 0} width="18" height="12" rx="2" />
            <text x="-16" y="0" className="sw-name">{inp.id}</text><text x="-16" y="15" className="sw-val">{inputs[i]}</text>
          </g>
        )
      })}

      {circuit.nodes.map((n, k) => {
        const c = place(n)
        const sel = selection && 'node' in selection && selection.node === n.id
        return (
          <g key={n.id} className={`gate ${sel ? 'sel' : ''} ${gateWidth(n.kind) === 100 ? 'block' : ''}`} transform={`translate(${c.x} ${c.y})`} tabIndex={0} role="button"
            aria-label={`Peça ${k + 1}, ${GATES[n.kind].name}. Setas movem, Delete remove.`}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onSelect({ node: n.id }) }}
            onKeyDown={(e) => nodeKey(e, n)}
            onPointerDown={(e) => down(e, (p) => ({ type: 'node', id: n.id, dx: p.x - c.x, dy: p.y - c.y, x: c.x, y: c.y, sx: p.x, sy: p.y, moved: false }))}>
            <GateShape kind={n.kind} />
          </g>
        )
      })}

      {from && drag?.type === 'wire' && (() => {
        const e = target ?? drag
        return <path className="ghost" d={from.side === 'out' ? cable(from.x, from.y, e.x, e.y) : cable(e.x, e.y, from.x, from.y)} />
      })()}

      {ports.map((p) => {
        const s = p.side === 'out' ? signal.outOf(p.key) : signal.into(p.key)
        const cls = `port ${s === 1 ? 'on' : ''} ${active && active.side !== p.side ? 'open' : ''} ${(active === p || (active?.key === p.key && active.side === p.side) || target === p) ? 'active' : ''}`
        return (
          <g key={p.side + p.key} className={cls} transform={`translate(${p.x} ${p.y})`} tabIndex={0} role="button" aria-label={`Ponto de ligação: ${p.label}`}
            aria-pressed={active?.key === p.key && active.side === p.side} data-port={p.side + p.key} onKeyDown={press(() => tapPort(p))}
            onPointerDown={(e) => down(e, (q) => ({ type: 'wire', port: p, ...q, sx: q.x, sy: q.y, moved: false }))}>
            <circle r="16" fill="transparent" /><circle className="dot" r="7" />
          </g>
        )
      })}
    </svg>
  )
}
