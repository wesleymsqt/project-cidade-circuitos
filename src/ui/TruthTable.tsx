import type { Level } from '../engine/levels'
import { rowBits, type Signal } from '../engine/circuit'
import { t } from '../i18n'

interface Props { level: Level; lit: Signal[][]; tested: number; current: number; onPick: (row: number) => void }

/** A mesma informação das janelas, no formato tradicional. */
export function TruthTable({ level, lit, tested, current, onPick }: Props) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr">{t('Tabela-verdade: valor pedido e valor obtido em cada combinação das chaves', 'Truth table: wanted value and actual value for each combination of switches')}</caption>
        <thead><tr>
          {level.inputs.map((i) => <th key={i.id} scope="col">{i.id}</th>)}
          {level.outputs.map((o) => <th key={o} scope="col" className="out">{o} {t('pedido', 'wanted')}</th>)}
          {level.outputs.map((o) => <th key={o} scope="col" className="out">{o} {t('obtido', 'got')}</th>)}
        </tr></thead>
        <tbody>
          {level.target[0].map((_, row) => (
            <tr key={row} className={row === current ? 'now' : undefined} onClick={() => onPick(row)}>
              {rowBits(row, level.inputs.length).map((b, i) => (
                <td key={i}>{i === 0 ? <button aria-label={`${t('Usar combinação', 'Use combination')} ${rowBits(row, level.inputs.length).join('')}`} aria-pressed={row === current}>{b}</button> : b}</td>
              ))}
              {level.target.map((col, o) => <td key={o} className="out">{col[row]}</td>)}
              {level.target.map((col, o) => {
                const known = row < tested || row === current
                const bad = row < tested && lit[o][row] !== col[row]
                return <td key={o} className={`out ${bad ? 'bad' : ''}`}>{known ? (lit[o][row] ?? t('sem sinal', 'no signal')) : ''}{bad && <span className="sr"> {t('errado', 'wrong')}</span>}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
