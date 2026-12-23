import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { GATES, type Bit } from '../engine/gates'
import { evaluate, type Circuit, type Node, type Port } from '../engine/circuit'
import type { Level } from '../engine/levels'
import { gateText, pinName, t } from '../i18n'
import { calm, COLORS } from './cityRun'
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
  celebrate: boolean
}

const SNAP = 36
/** Faixa livre para peças, sem encostar nos pontos dos prédios e das chaves. */
export const TOP = 92, BOTTOM = 142
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
type Pt = { x: number; y: number }
/** Curva que sobe de a até b passando por m. A tangente no meio segue a linha entre as pontas, para não fazer bico. */
const cable = (a: Pt, m: Pt, b: Pt) => {
  const dx = b.x - a.x, dy = b.y - a.y, d = clamp(Math.abs(dy) * 0.4, 18, 70)
  return `M${a.x} ${a.y}C${a.x} ${a.y - d} ${m.x - dx * 0.18} ${m.y - dy * 0.18} ${m.x} ${m.y}S${b.x} ${b.y + d} ${b.x} ${b.y}`
}
const middle = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 8 })
interface End { a: Pt; b: Pt; on: boolean; from: Port }
interface Spring { m: Pt; v: Pt; phase: number; charge: number; from: Port }
const SVG = 'http://www.w3.org/2000/svg'

export function Board({ level, circuit, inputs, selection, onSelect, onToggle, onConnect, onMove, onDelete, celebrate }: Props) {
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
  /** Os cabos são movidos fora do React, a cada quadro: o meio de cada um é preso por uma mola. */
  const ends = useRef(new Map<Port, End>())
  const wireEls = useRef(new Map<Port, SVGGElement>())
  const springs = useRef(new Map<Port, Spring>())
  const bits = useRef<SVGGElement>(null)
  const pieces = useRef<{ e: SVGRectElement; x: number; y: number; vx: number; vy: number; t: number }[]>([])
  const booted = useRef(false)
  const burst = (p: Pt, n = 14) => {
    if (calm() || !bits.current) return
    for (let i = 0; i < n; i++) {
      const e = document.createElementNS(SVG, 'rect'), ang = Math.random() * 6.28, v = 2 + Math.random() * 5
      e.setAttribute('width', '6'); e.setAttribute('height', '6'); e.setAttribute('fill', COLORS[i % 4])
      bits.current.appendChild(e)
      pieces.current.push({ e, ...p, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 1 })
    }
  }
  const step = (dt: number) => {
    const k = Math.min(dt / 16.7, 2), still = calm()
    for (const key of springs.current.keys()) if (!ends.current.has(key)) springs.current.delete(key)
    for (const [key, e] of ends.current) {
      const g = wireEls.current.get(key)
      if (!g) continue
      const rest = middle(e.a, e.b)
      let s = springs.current.get(key)
      if (!s || s.from !== e.from) {
        s = { m: booted.current && !still ? { x: rest.x, y: rest.y + 45 } : rest, v: { x: 0, y: 0 }, phase: Math.random(), charge: 0, from: e.from }
        springs.current.set(key, s)
        if (booted.current) burst(e.b)
      }
      if (still) s.m = rest
      else {
        s.v.x = (s.v.x + (rest.x - s.m.x) * 0.1 * k) * 0.88 ** k; s.v.y = (s.v.y + (rest.y - s.m.y) * 0.1 * k) * 0.88 ** k
        s.m.x += s.v.x * k; s.m.y += s.v.y * k
      }
      const d = cable(e.a, s.m, e.b), paths = g.querySelectorAll('path')
      paths.forEach((p) => p.setAttribute('d', d))
      s.charge = clamp(s.charge + (e.on ? 0.06 : -0.1) * k, 0, 1)
      const sparks = g.querySelectorAll('rect')
      if (still || s.charge === 0) { sparks.forEach((r) => r.setAttribute('opacity', '0')); continue }
      const total = paths[2].getTotalLength()
      s.phase = (s.phase + (2.4 * k) / Math.max(total, 40)) % 1
      sparks.forEach((r, i) => {
        const p = paths[2].getPointAtLength(((s.phase + i / 3) % 1) * total)
        r.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); r.setAttribute('opacity', s.charge.toFixed(2))
      })
    }
    pieces.current = pieces.current.filter((p) => {
      p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.16 * k; p.t -= 0.022 * k
      p.e.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); p.e.setAttribute('opacity', String(Math.max(0, p.t)))
      if (p.t <= 0) p.e.remove()
      return p.t > 0
    })
  }
  // Quando a tela muda de tamanho os cabos já nascem no lugar, sem balançar nem soltar faíscas.
  const drawnSize = useRef(size)
  useLayoutEffect(() => {
    const resized = drawnSize.current !== size, was = booted.current
    if (resized) { springs.current.clear(); booted.current = false; drawnSize.current = size }
    step(0)
    booted.current = was
  })
  useEffect(() => {
    booted.current = true
    if (calm()) return
    let raf = 0, last = performance.now()
    const loop = (t: number) => { step(t - last); last = t; raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => {
    if (!celebrate) return
    let n = 0
    const id = setInterval(() => { burst({ x: w * (0.15 + Math.random() * 0.7), y: h * (0.15 + Math.random() * 0.6) }, 16); if (++n > 6) clearInterval(id) }, 120)
    return () => clearInterval(id)
  }, [celebrate])
  const place = (n: Node) => {
    const half = gateWidth(n.kind) / 2 + 4
    const moving = drag?.type === 'node' && drag.id === n.id ? drag : null
    return { x: clamp(moving ? moving.x : n.x * w, half, w - half), y: clamp(moving ? moving.y : n.y * h, TOP, h - BOTTOM) }
  }
  const spread = (i: number, n: number) => ((i + 0.5) / n) * w

  const ports: P[] = [
    ...level.inputs.map((inp, i): P => ({ key: `in${i}:0`, side: 'out', x: spread(i, level.inputs.length), y: h - 70, label: `${t('chave', 'switch')} ${inp.id}` })),
    ...level.outputs.map((o, i): P => ({ key: `out${i}:0`, side: 'in', x: spread(i, level.outputs.length), y: 22, label: `${t('prédio', 'building')} ${o}` })),
    ...circuit.nodes.flatMap((n, k) => {
      const c = place(n)
      const g = GATES[n.kind]
      const mk = (side: Side) => (name: string, i: number): P => {
        const o = portOffset(n.kind, side, i)
        return { key: `${n.id}:${i}`, side, x: c.x + o.x, y: c.y + o.y, label: `${side === 'in' ? t('entrada', 'input') : t('saída', 'output')} ${side === 'out' ? pinName(name) : name} ${t('da peça', 'of piece')} ${k + 1}, ${gateText(n.kind).label}` }
      }
      return [...g.ins.map(mk('in')), ...g.outs.map(mk('out'))]
    }),
  ]
  const find = (key: Port, side: Side) => ports.find((p) => p.key === key && p.side === side)
  const signal = evaluate(circuit, inputs)

  ends.current = new Map(circuit.wires.flatMap((wire): [Port, End][] => {
    const a = find(wire.from, 'out'), b = find(wire.to, 'in')
    return a && b ? [[wire.to, { a, b, on: signal.outOf(wire.from) === 1, from: wire.from }]] : []
  }))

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
      role="group" aria-label={t('Subsolo: área de montagem do circuito', 'Underground: circuit building area')}>

      {circuit.wires.map((wire) => {
        const a = find(wire.from, 'out'), b = find(wire.to, 'in')
        if (!a || !b) return null
        const s = signal.outOf(wire.from)
        const sel = selection && 'wire' in selection && selection.wire === wire.to
        const pick = () => { setPending(null); onSelect({ wire: wire.to }) }
        return (
          <g key={wire.to} ref={(el) => { if (el) wireEls.current.set(wire.to, el); else wireEls.current.delete(wire.to) }} className={`wire ${s === 1 ? 'on' : s === null ? 'dead' : ''} ${sel ? 'sel' : ''}`} tabIndex={0} role="button"
            aria-label={`${t('Cabo de', 'Wire from')} ${a.label} ${t('até', 'to')} ${b.label}, ${s === 1 ? t('ligado', 'on') : s === 0 ? t('desligado', 'off') : t('sem sinal', 'no signal')}`}
            onPointerDown={(e) => { e.stopPropagation(); pick() }} onKeyDown={press(pick)}>
            <path className="hit" /><path className="case" /><path className="core" />
            {[0, 1, 2].map((i) => <rect key={i} className="spark" x="-3.5" y="-3.5" width="7" height="7" opacity="0" />)}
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
            aria-label={`${t('Chave', 'Switch')} ${inp.id}, ${inp.means}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onToggle(i)} onKeyDown={press(() => onToggle(i))}>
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
          <g key={n.id} className={`gate k-${n.kind} ${signal.outOf(`${n.id}:${GATES[n.kind].outs.length - 1}`) === 1 ? 'on' : ''} ${sel ? 'sel' : ''} ${gateWidth(n.kind) === 100 ? 'block' : ''}`} transform={`translate(${c.x} ${c.y})`} tabIndex={0} role="button"
            aria-label={`${t('Peça', 'Piece')} ${k + 1}, ${gateText(n.kind).name}. ${t('Setas movem, Delete remove.', 'Arrow keys move it, Delete removes it.')}`}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onSelect({ node: n.id }) }}
            onKeyDown={(e) => nodeKey(e, n)}
            onPointerDown={(e) => down(e, (p) => ({ type: 'node', id: n.id, dx: p.x - c.x, dy: p.y - c.y, x: c.x, y: c.y, sx: p.x, sy: p.y, moved: false }))}>
            <GateShape kind={n.kind} />
          </g>
        )
      })}

      {from && drag?.type === 'wire' && (() => {
        const e = target ?? drag
        const [a, b] = from.side === 'out' ? [from, e] : [e, from]
        return <path className="ghost" d={cable(a, middle(a, b), b)} />
      })()}

      {ports.map((p) => {
        const s = p.side === 'out' ? signal.outOf(p.key) : signal.into(p.key)
        const cls = `port ${s === 1 ? 'on' : ''} ${active && active.side !== p.side ? 'open' : ''} ${(active === p || (active?.key === p.key && active.side === p.side) || target === p) ? 'active' : ''}`
        return (
          <g key={p.side + p.key} className={cls} transform={`translate(${p.x} ${p.y})`} tabIndex={0} role="button" aria-label={`${t('Ponto de ligação', 'Connection point')}: ${p.label}`}
            aria-pressed={active?.key === p.key && active.side === p.side} data-port={p.side + p.key} onKeyDown={press(() => tapPort(p))}
            onPointerDown={(e) => down(e, (q) => ({ type: 'wire', port: p, ...q, sx: q.x, sy: q.y, moved: false }))}>
            <circle r="16" fill="transparent" /><circle className="dot" r="7" />
          </g>
        )
      })}
      <g ref={bits} className="bits" aria-hidden="true" />
    </svg>
  )
}
