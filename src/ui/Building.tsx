import { useRef, type KeyboardEvent } from 'react'
import type { Bit } from '../engine/gates'
import { rowBits, type Signal } from '../engine/circuit'
import { t } from '../i18n'

const WALLS = ['#3d1038', '#22400f', '#0e2f5e', '#46350a']
const EDGES = ['#ff2e88', '#8fe02a', '#1e9bff', '#ffc21a']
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
  const wall = WALLS[look % 4], edge = EDGES[look % 4]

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
      role={onPick ? 'group' : undefined} aria-label={onPick ? `${t('Prédio', 'Building')} ${name}` : undefined} aria-hidden={onPick ? undefined : true}>
      {look % 4 === 0 && <path d={`M${width - 44} ${ROOF - 10}v10M${width - 22} ${ROOF - 10}v10M${width - 50} ${ROOF - 27}h34v17h-34z`} fill="#17184a" stroke={edge} strokeWidth="2.5" />}
      {look % 4 === 1 && <path d={`M26 ${ROOF}V6M16 12h20M20 20h12`} stroke={edge} strokeWidth="3" fill="none" />}
      {look % 4 === 2 && <path d={`M14 ${ROOF}v-8h12v-8h${width - 52}v8h12v8`} fill={wall} stroke={edge} strokeWidth="2.5" />}
      {look % 4 === 3 && <path d={`M14 ${ROOF}v-14h${width * 0.45}v14`} fill={wall} stroke={edge} strokeWidth="2.5" />}
      <rect x="1.5" y={ROOF} width={width - 3} height={height - ROOF + 4} fill={wall} stroke={edge} strokeWidth="3" />
      {target.map((want, row) => {
        const x = left + (row % cols) * (W + GX)
        const y = ROOF + 14 + Math.floor(row / cols) * (H + GY)
        const on = lit[row] === 1
        const bits = rowBits(row, inputs).join('')
        const label = `${t('Janela', 'Window')} ${bits}: ${want ? t('com morador, precisa de luz', 'someone is home, needs light') : t('vazia, deve ficar apagada', 'empty, must stay dark')}. ${on ? t('Acesa', 'Lit') : t('Apagada', 'Dark')}${wrong?.[row] ? t(', errada', ', wrong') : ''}`
        return (
          <g key={row} data-row={row} className={onPick ? 'window' : undefined} onClick={onPick && (() => onPick(row))}
            onKeyDown={onPick && ((e) => key(e, row))} role={onPick ? 'button' : undefined} aria-label={onPick ? label : undefined}
            aria-pressed={onPick ? row === current : undefined} tabIndex={onPick ? (row === (current ?? 0) ? 0 : -1) : undefined}>
            <rect x={x - GX / 2} y={y - 4} width={W + GX} height={H + GY} fill="transparent" />
            <rect className="glass" x={x} y={y} width={W} height={H} fill={on ? '#FFC21A' : '#0A0A2A'} />
            {want === 1 && <path d={`M${x + 9} ${y + 8}h10v9h-10zM${x + 7} ${y + 20}h14v3h3v9h-20v-9h3z`} fill={on ? '#4A2405' : '#7C84C9'} />}
            {row === current && <rect className="ring" x={x - 2.5} y={y - 2.5} width={W + 5} height={H + 4.5} fill="none" stroke="#fff" strokeWidth="3" />}
            {wrong?.[row] && <g className="wrong"><circle cx={x + W - 1} cy={y + 1} r="8" fill="#fff" stroke="#A3122A" strokeWidth="2" /><path d={`M${x + W - 4} ${y - 2}l6 6m0-6l-6 6`} stroke="#A3122A" strokeWidth="2.5" /></g>}
            {onPick && <text className="sill" x={x + W / 2} y={y + H + 13} textAnchor="middle">{bits}</text>}
          </g>
        )
      })}
      <rect x={width / 2 - 24} y={height - DOOR + 6} width="48" height="18" fill="#0A0A2A" />
      <text x={width / 2} y={height - DOOR + 20} textAnchor="middle" className="plate">{name}</text>
      <rect x={width / 2 - 9} y={height - 14} width="18" height="14" fill="#0A0A2A" />
    </svg>
  )
}
