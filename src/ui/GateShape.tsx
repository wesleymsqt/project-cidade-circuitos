import { GATES, type Kind } from '../engine/gates'
import { gateText, pinName } from '../i18n'

export const gateWidth = (k: Kind) => (GATES[k].ins.length > 2 || k === 'HALF' ? 100 : 62)
/** Posição das portas em relação ao centro da peça. O sinal sobe: entra por baixo e sai por cima. */
export function portOffset(k: Kind, side: 'in' | 'out', i: number) {
  const n = side === 'in' ? GATES[k].ins.length : GATES[k].outs.length
  const gap = gateWidth(k) === 100 ? (n === 3 ? 34 : 44) : 32
  return { x: (i - (n - 1) / 2) * gap, y: side === 'in' ? 36 : -36 }
}

/** Símbolos da norma ANSI girados para cima, porque na cidade a energia sobe. */
export function GateShape({ kind, bare }: { kind: Kind; bare?: boolean }) {
  const g = GATES[kind], { label } = gateText(kind)
  const stubs = [
    ...g.ins.map((_, i) => { const p = portOffset(kind, 'in', i); return `M${p.x} 36V14` }),
    ...g.outs.map((_, i) => { const p = portOffset(kind, 'out', i); return `M${p.x} -36V-14` }),
  ].join('')
  return (
    <>
      <path d={stubs} className="stub" />
      {kind === 'NOT' && <><path className="body" d="M-27 24H27L0 -16Z" /><circle className="body" cy="-21" r="5" /></>}
      {kind === 'AND' && <path className="body" d="M-28 24V0A28 26 0 0 1 28 0V24Z" />}
      {(kind === 'OR' || kind === 'XOR') && <path className="body" d="M-29 24Q0 11 29 24Q29 -8 0 -27Q-29 -8 -29 24Z" />}
      {kind === 'XOR' && <path className="arc" d="M-29 30Q0 17 29 30" />}
      {gateWidth(kind) === 100 && <>
        <rect className="body" x="-50" y="-25" width="100" height="50" rx="5" />
        {g.ins.map((n, i) => <text key={`i${n}`} className="pin" x={portOffset(kind, 'in', i).x} y="21">{n}</text>)}
        {g.outs.map((n, i) => <text key={`o${n}`} className="pin" x={portOffset(kind, 'out', i).x} y="-13">{pinName(n)}</text>)}
      </>}
      {!bare && <text className={`gate-label ${label.length > 7 ? 'long' : ''}`} y={kind === 'NOT' ? 18 : 5}>{label}</text>}
    </>
  )
}
