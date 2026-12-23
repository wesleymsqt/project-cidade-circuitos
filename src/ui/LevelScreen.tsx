import { useCallback, useEffect, useRef, useState } from 'react'
import { type Bit, type Kind } from '../engine/gates'
import { bitsRow, connect, EMPTY, evaluate, removeNode, rowBits, verify, type Circuit, type Port, type Report } from '../engine/circuit'
import { DISTRICTS, LEVELS, type Level } from '../engine/levels'
import { activeSession, log, savedCircuit, saveCircuit, saveSolved, solvedLevels, storageFailed } from '../data/store'
import { gateText, levelText, t } from '../i18n'
import { Board, BOTTOM, TOP, type Selection } from './Board'
import { Building } from './Building'
import { GateShape, gateWidth } from './GateShape'
import { LangSwitch } from './LangSwitch'
import { Runner } from './Runner'
import { TruthTable } from './TruthTable'

type History = { past: Circuit[]; now: Circuit; future: Circuit[] }
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const Icon = ({ d }: { d: string }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>

export function LevelScreen({ level }: { level: Level }) {
  const text = levelText(level)
  const index = LEVELS.indexOf(level)
  const next = LEVELS[index + 1]
  const district = DISTRICTS.findIndex((d) => d.levels.includes(level))
  const session = activeSession()
  const n = level.inputs.length

  const [hist, setHist] = useState<History>(() => ({ past: [], now: savedCircuit(level.id), future: [] }))
  const [inputs, setInputs] = useState<Bit[]>(() => rowBits(0, n))
  const [selection, setSelection] = useState<Selection>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [tested, setTested] = useState(0)
  const [hints, setHints] = useState(0)
  const [message, setMessage] = useState<'' | 'storage' | 'loop'>('')
  const [table, setTable] = useState(session?.group === 'tabela')
  const timer = useRef<number | undefined>(undefined)
  const groundRef = useRef<HTMLDivElement>(null)
  const wonRef = useRef<HTMLElement>(null)
  const circuit = hist.now
  const rows = 2 ** n
  const running = report !== null && tested < rows
  const finished = report !== null && !running
  const current = bitsRow(inputs)

  useEffect(() => {
    log('level_open', level.id, { solved: level.id in solvedLevels() })
    const vis = () => log(document.hidden ? 'hidden' : 'visible', level.id)
    document.addEventListener('visibilitychange', vis)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      clearInterval(timer.current)
      log('level_leave', level.id)
    }
  }, [level])

  const clearTest = useCallback(() => { clearInterval(timer.current); setReport(null); setTested(0) }, [])

  const commit = (c: Circuit, keepTest = false) => {
    setHist((h) => ({ past: [...h.past.slice(-99), h.now], now: c, future: [] }))
    saveCircuit(level.id, c)
    if (!keepTest) clearTest()
    setMessage(storageFailed() ? 'storage' : '')
  }
  const travel = (dir: 'undo' | 'redo') => {
    const { past, now, future } = hist
    const c = dir === 'undo' ? past.at(-1) : future[0]
    if (!c) return
    setHist(dir === 'undo' ? { past: past.slice(0, -1), now: c, future: [now, ...future] } : { past: [...past, now], now: c, future: future.slice(1) })
    saveCircuit(level.id, c)
    clearTest(); setSelection(null); setMessage('')
    log(dir, level.id)
  }

  const add = (kind: Kind) => {
    // Procura uma vaga sem peça por perto, medindo em pixels para valer também em telas estreitas.
    const { width: w, height: h } = groundRef.current!.getBoundingClientRect()
    const half = gateWidth(kind) / 2
    const spots = [0.5, 0, 1].flatMap((fy) => [0.5, 0.17, 0.83, 0.33, 0.67].map((fx) => ({ x: Math.max(half + 4, Math.min(w - half - 4, fx * w)) / w, y: (TOP + fy * (h - TOP - BOTTOM)) / h })))
    const gap = (s: { x: number; y: number }) => Math.min(9, ...circuit.nodes.map((m) =>
      Math.max((Math.abs(m.x - s.x) * w) / (half + gateWidth(m.kind) / 2 + 12), (Math.abs(m.y - s.y) * h) / 84)))
    const spot = spots.find((s) => gap(s) >= 1) ?? spots.reduce((a, b) => (gap(b) > gap(a) ? b : a))
    let id = 0
    while (circuit.nodes.some((m) => m.id === `n${id}`)) id++
    commit({ ...circuit, nodes: [...circuit.nodes, { id: `n${id}`, kind, ...spot }] })
    setSelection({ node: `n${id}` })
    log('piece_add', level.id, { kind })
  }
  const link = (from: Port, to: Port) => {
    if (circuit.wires.some((w) => w.from === from && w.to === to)) return
    const c = connect(circuit, from, to)
    if (!c) {
      setMessage('loop')
      log('wire_refused', level.id, { from, to })
      return
    }
    commit(c)
    log('wire_add', level.id, { from, to })
  }
  const remove = () => {
    if (!selection) return
    if ('node' in selection) {
      log('piece_remove', level.id, { kind: circuit.nodes.find((m) => m.id === selection.node)?.kind })
      commit(removeNode(circuit, selection.node))
    } else {
      log('wire_remove', level.id, { to: selection.wire })
      commit({ ...circuit, wires: circuit.wires.filter((w) => w.to !== selection.wire) })
    }
    setSelection(null)
  }
  const setRow = (row: number, via: string) => {
    if (running) return
    setInputs(rowBits(row, n))
    log('input_set', level.id, { row, via })
  }

  const test = () => {
    if (running) return
    const r = verify(circuit, n, level.target)
    setSelection(null); setMessage(''); setReport(r)
    log('test', level.id, { ok: r.ok, wrong: r.wrong, dead: r.dead.length, pieces: circuit.nodes.length, wires: circuit.wires.length, circuit })
    if (r.ok) saveSolved(level.id, circuit.nodes.length)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTested(rows); return }
    let row = 0
    setTested(0)
    clearInterval(timer.current)
    timer.current = window.setInterval(() => {
      setInputs(rowBits(row, n))
      setTested(++row)
      if (row >= rows) clearInterval(timer.current)
    }, rows > 8 ? 110 : 190)
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k === 'z' || k === 'y') { e.preventDefault(); travel(k === 'y' || e.shiftKey ? 'redo' : 'undo') }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const live = evaluate(circuit, inputs)
  const lit = level.outputs.map((_, o) => level.target[o].map((_, r) =>
    report && r < tested ? report.got[o][r] : r === current ? live.into(`out${o}:0`) : null))
  const bad = report ? level.target.map((col, o) => col.map((v, r) => r < tested && report.got[o][r] !== v)) : undefined

  let status = message === 'storage' ? t('O navegador não deixou salvar. Seu circuito some se você fechar a página.', 'The browser did not allow saving. Your circuit will be lost if you close the page.')
    : message === 'loop' ? t('Esse cabo faria a energia andar em círculo. Leve o sinal sempre das chaves para os prédios.', 'That wire would make the power run in a circle. Always take the signal from the switches to the buildings.') : ''
  if (!status && finished) {
    if (report.ok) status = ''
    else if (report.dead.length) {
      const many = report.dead.length > 1, names = report.dead.map((o) => text.outputs[o]).join(t(' e ', ' and '))
      status = t(`Falta cabo: o sinal não chega ${many ? 'aos prédios' : 'ao prédio'} ${names}. Confira se todas as entradas das peças no caminho estão ligadas.`,
        `Missing wire: the signal does not reach ${many ? 'buildings' : 'building'} ${names}. Check that every input of the pieces along the way is connected.`)
    } else status = t(`${plural(report.wrong, table ? 'linha errada' : 'janela errada', table ? 'linhas erradas' : 'janelas erradas')}. Toque em uma delas para ver o caminho da energia nessa combinação.`,
      `${plural(report.wrong, table ? 'wrong row' : 'wrong window', table ? 'wrong rows' : 'wrong windows')}. Tap one to see the path the power takes in that combination.`)
  }
  const keys = level.inputs.map((i) => i.id).join(', ')
  const won = finished && report.ok
  const reading = won ? t('Todas as combinações certas.', 'Every combination is right.') : `${text.outputs.map((o, i) => {
    const v = live.into(`out${i}:0`)
    return `${o} ${v === null ? t('sem cabo', 'has no wire') : v ? t('com luz', 'is lit') : t('sem luz', 'is dark')}`
  }).join(', ')}.`

  // No celular o texto fica acima do circuito: leva a pessoa até ele depois de ela ver o prédio aceso.
  useEffect(() => {
    if (!won) return
    const wait = setTimeout(() => wonRef.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 900)
    return () => clearTimeout(wait)
  }, [won])

  return (
    <main className={`level c${district}`}>
      <aside className="brief">
        <div className="top"><a href="#/" className="back">{t('Voltar para a cidade', 'Back to the city')}</a><LangSwitch /></div>
        <h1>{text.title}</h1>
        <p className="story">{text.story}</p>
        <dl className="keys">{text.inputs.map((i) => <div key={i.id}><dt>{i.id}</dt><dd>{i.means}</dd></div>)}</dl>
        {won ? (
          <section ref={wonRef} className="won" aria-live="polite">
            <h2>{text.title} {t('tem luz', 'has light')}</h2>
            <p>{text.learned}</p>
            <p className="formula">{text.formula}</p>
            {level.par > 0 && <p>{circuit.nodes.length > level.par
              ? t(`Você usou ${plural(circuit.nodes.length, 'peça', 'peças')}. Dá para fazer com ${level.par}.`, `You used ${plural(circuit.nodes.length, 'piece', 'pieces')}. It can be done with ${level.par}.`)
              : t(`Você usou ${plural(circuit.nodes.length, 'peça', 'peças')}${circuit.nodes.length < level.par ? `, menos que as ${level.par} da nossa solução` : ', o mesmo que a nossa solução'}.`,
                `You used ${plural(circuit.nodes.length, 'piece', 'pieces')}${circuit.nodes.length < level.par ? `, fewer than the ${level.par} in our solution` : ', the same as our solution'}.`)}</p>}
            <a className="cta" href={next ? `#/predio/${next.id}` : '#/'}>{next ? `${t('Ir para', 'Go to')} ${levelText(next).title}` : t('Ver a cidade acesa', 'See the city lit up')}</a>
          </section>
        ) : (
          <>
            <p className="legend">{table
              ? t('Cada linha é uma posição das chaves. Pedido 1 precisa de luz. Pedido 0 fica apagado. Toque em uma linha para usar essa posição.', 'Each row is a setting of the switches. Wanted 1 needs light. Wanted 0 stays dark. Tap a row to use that setting.')
              : t(`Janela com morador precisa de luz. Janela vazia fica apagada. O número embaixo dela é a posição das chaves ${keys}. Toque em uma janela para usar essa posição.`,
                `A window with someone home needs light. An empty window stays dark. The number below it is the setting of ${n > 1 ? 'switches' : 'switch'} ${keys}. Tap a window to use that setting.`)}</p>
            {hints > 0 && <ol className="hints">{text.hints.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>}
            {hints < level.hints.length && <button className="quiet" onClick={() => { log('hint', level.id, { n: hints + 1 }); setHints(hints + 1) }}>{hints ? t('Ver mais uma dica', 'See another hint') : t('Ver uma dica', 'See a hint')}</button>}
          </>
        )}
        {!session && <button className="quiet" onClick={() => setTable(!table)}>{table ? t('Mostrar prédios', 'Show buildings') : t('Mostrar tabela-verdade', 'Show truth table')}</button>}
      </aside>

      <div className="stage">
        <div className="street">
          {table
            ? <TruthTable level={text} lit={lit} tested={tested} current={current} onPick={(r) => setRow(r, 'tabela')} />
            : text.outputs.map((o, i) => (
              <div className="plot" key={o}>
                <Building name={o} inputs={n} target={level.target[i]} lit={lit[i]} wrong={bad?.[i]} current={current} look={index + i} onPick={(r) => setRow(r, 'janela')} />
              </div>
            ))}
          {won && <Runner />}
        </div>
        <div className="ground" ref={groundRef}>
          <Board celebrate={won} level={text} circuit={circuit} inputs={inputs} selection={selection} onSelect={setSelection}
            onToggle={(i) => setRow(current ^ (1 << (n - 1 - i)), 'chave')} onConnect={link} onDelete={remove}
            onMove={(id, x, y) => { commit({ ...circuit, nodes: circuit.nodes.map((m) => (m.id === id ? { ...m, x, y } : m)) }, true); log('piece_move', level.id) }} />
          {circuit.wires.length + circuit.nodes.length === 0 && <p className="tip">{level.pieces.length ? t('Escolha uma peça abaixo e ligue os pontos com cabos.', 'Pick a piece below and connect the dots with wires.') : t('Arraste de um ponto a outro para passar o cabo, ou toque nos dois.', 'Drag from one dot to the other to run the wire, or tap both.')}</p>}
        </div>
        <p className="status" role="status">{status || reading}</p>
        <div className="tools">
          <div className="pieces" role="group" aria-label={t('Peças', 'Pieces')}>
            {level.pieces.map((k) => (
              <button key={k} className={`piece k-${k}`} onClick={() => add(k)} title={`${gateText(k).name}. ${gateText(k).rule}`} aria-label={`${t('Adicionar', 'Add')} ${gateText(k).name}. ${gateText(k).rule}`}>
                <svg viewBox="-54 -40 108 80" aria-hidden="true"><GateShape kind={k} bare /></svg>
                <span>{gateText(k).label}</span>
              </button>
            ))}
          </div>
          <div className="actions">
            <button onClick={remove} disabled={!selection}><Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /><span>{t('Remover', 'Remove')}</span></button>
            <button onClick={() => travel('undo')} disabled={!hist.past.length}><Icon d="M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" /><span>{t('Desfazer', 'Undo')}</span></button>
            <button onClick={() => travel('redo')} disabled={!hist.future.length}><Icon d="M15 5l5 5-5 5M20 10H10a5 5 0 0 0 0 10h3" /><span>{t('Refazer', 'Redo')}</span></button>
            <button onClick={() => { commit(EMPTY); setSelection(null); log('reset', level.id) }} disabled={!circuit.nodes.length && !circuit.wires.length}><Icon d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5" /><span>{t('Limpar', 'Clear')}</span></button>
            <button className="cta" onClick={test} disabled={running}>{t('Ligar a cidade', 'Power the city')}</button>
          </div>
        </div>
      </div>
    </main>
  )
}
