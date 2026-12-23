import { useRef, type KeyboardEvent } from 'react'
import type { Bit } from '../engine/gates'
import { rowBits, type Signal } from '../engine/circuit'

const WALLS = ['#D8574A', '#4F9A94', '#E3C98F', '#7D8FC4']
const W = 28, H = 32, GX = 8, GY = 19, PAD = 14, ROOF = 34, DOOR = 40

interface Props {
  name: string
  inputs: number
  target: Bit[]
  /** Luz de cada janela. `null` é apagada, ainda sem teste. */
  lit: Signal[]
  /** Marca as janelas testadas que não bateram com o pedido. */
  wrong?: boolean[]
  current?: number
  look: number
  onPick?: (row: number) => void
}

export function Building({ name, inputs, target, lit, wrong, current, look, onPick }: Props) {
  const ref = useRef<SVGSVGElement>(null)
  const cols = inputs <= 2 ? 2 : 4
  const rows = target.length / cols
  const width = Math.max(cols * (W + GX) - GX + PAD * 2, 96)
  const left = (width - (cols * (W + GX) - GX)) / 2
  const height = ROOF + 14 + rows * (H + GY) + DOOR
  const wall = WALLS[look % WALLS.length]

  const key = (e: KeyboardEvent, row: number) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
    if (step === undefined || !onPick) return
    e.preventDefault()
    const next = row + step
    if (next < 0 || next >= target.length) return
    onPick(next)
    ref.current?.querySelector<SVGGElement>(`[data-row="${next}"]`)?.focus()
  }

  return (
    <svg ref={ref} className="building" viewBox={`0 0 ${width} ${height}`} style={{ aspectRatio: `${width} / ${height}` }}
      role={onPick ? 'group' : undefined} aria-label={onPick ? `Prédio ${name}` : undefined} aria-hidden={onPick ? undefined : true}>
      {look % 4 === 0 && <><path d={`M${width - 44} ${ROOF - 10}v12M${width - 22} ${ROOF - 10}v12`} stroke="#5B6091" strokeWidth="3" /><rect x={width - 50} y={ROOF - 28} width="34" height="19" rx="3" fill="#3F6FA8" /></>}
      {look % 4 === 1 && <path d={`M26 ${ROOF + 2}V6M16 12h20M19 20h14`} stroke="#5B6091" strokeWidth="3" fill="none" />}
      {look % 4 === 2 && <path d={`M0 ${ROOF + 1}L${width / 2} 10L${width} ${ROOF + 1}Z`} fill="#A8463C" />}
      {look % 4 === 3 && <rect x="14" y={ROOF - 14} width={width * 0.45} height="16" fill={wall} />}
      <rect y={ROOF} width={width} height={height - ROOF} fill={wall} />
      <rect y={ROOF} width={width} height="5" fill="#1B1E3C" opacity=".25" />
      {target.map((want, row) => {
        const x = left + (row % cols) * (W + GX)
        const y = ROOF + 14 + Math.floor(row / cols) * (H + GY)
        const on = lit[row] === 1
        const bits = rowBits(row, inputs).join('')
        const label = `Janela ${bits}: ${want ? 'com morador, precisa de luz' : 'vazia, deve ficar apagada'}. ${on ? 'Acesa' : 'Apagada'}${wrong?.[row] ? ', errada' : ''}`
        return (
          <g key={row} data-row={row} className={onPick ? 'window' : undefined} onClick={onPick && (() => onPick(row))}
            onKeyDown={onPick && ((e) => key(e, row))} role={onPick ? 'button' : undefined} aria-label={onPick ? label : undefined}
            aria-pressed={onPick ? row === current : undefined} tabIndex={onPick ? (row === (current ?? 0) ? 0 : -1) : undefined}>
            <rect x={x - GX / 2} y={y - 4} width={W + GX} height={H + GY} fill="transparent" />
            <rect className="glass" x={x} y={y} width={W} height={H} fill={on ? '#FFD34E' : '#22284F'} />
            {want === 1 && <path d={`M${x + 5} ${y + H}v-5q0-8 9-8t9 8v5zM${x + 14} ${y + 7}a5 5 0 1 0 .01 0z`} fill={on ? '#5A3216' : '#8E9BCB'} />}
            {row === current && <rect className="ring" x={x - 2.5} y={y - 2.5} width={W + 5} height={H + 4.5} fill="none" stroke="#fff" strokeWidth="3" />}
            {wrong?.[row] && <g className="wrong"><circle cx={x + W - 1} cy={y + 1} r="8" fill="#fff" stroke="#A3122A" strokeWidth="2" /><path d={`M${x + W - 4} ${y - 2}l6 6m0-6l-6 6`} stroke="#A3122A" strokeWidth="2.5" /></g>}
            {onPick && <text className="sill" x={x + W / 2} y={y + H + 13} textAnchor="middle">{bits}</text>}
          </g>
        )
      })}
      <rect x={width / 2 - 24} y={height - DOOR + 6} width="48" height="18" fill="#1B1E3C" />
      <text x={width / 2} y={height - DOOR + 20} textAnchor="middle" className="plate">{name}</text>
      <rect x={width / 2 - 9} y={height - 14} width="18" height="14" fill="#1B1E3C" opacity=".55" />
    </svg>
  )
}
