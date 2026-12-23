import { DISTRICTS, LEVELS } from '../engine/levels'
import { activeSession, solvedLevels } from '../data/store'
import { Building } from './Building'

/** No modo estudo a ordem é fixa, para todos os participantes passarem pela mesma sequência. */
export const isLocked = (id: string) => {
  if (!activeSession()) return false
  const i = LEVELS.findIndex((l) => l.id === id)
  return i > 0 && !(LEVELS[i - 1].id in solvedLevels())
}

export function Home() {
  const solved = solvedLevels()
  const session = activeSession()
  // O grupo da tabela não pode ver a tabela-verdade desenhada nas janelas.
  const plain = session?.group === 'tabela'
  const next = LEVELS.find((l) => !(l.id in solved))
  const count = LEVELS.filter((l) => l.id in solved).length
  return (
    <main className="home">
      {DISTRICTS.map((d, di) => (
        <section key={d.id} className={`district sky-${di}`} aria-labelledby={d.id}>
          {di === 0 && (
            <header className="hero">
              <h1>Cidade de Circuitos</h1>
              <p>Anoitece e a cidade está sem luz. Passe cabos sob a rua, combine peças lógicas e acenda cada prédio, até montar um pedaço de processador.</p>
              {next
                ? <a className="cta" href={`#/predio/${next.id}`}>{count ? `Continuar em ${next.title}` : 'Acender o primeiro prédio'}</a>
                : <p><strong>Todos os 16 prédios têm luz.</strong> Volte a qualquer um e tente com menos peças.</p>}
              {session && <p className="study-note">Participação {session.code} em andamento. <a href="#/estudo">Ver ou encerrar</a></p>}
            </header>
          )}
          <div className="district-head">
            <h2 id={d.id}>{d.name}</h2>
            <p><time>{d.time}</time> {d.about}</p>
          </div>
          <ul className="row">
            {d.levels.map((l) => {
              const i = LEVELS.indexOf(l)
              const done = l.id in solved
              const locked = isLocked(l.id)
              const body = <>
                <span className="lot">{l.target.map((t, o) => (
                  <Building key={o} name={l.outputs[o]} inputs={l.inputs.length} target={t.map(() => 0)} lit={t.map((v) => (done && (v || plain) ? 1 : 0))} look={i + o} />
                ))}</span>
                <span className="lot-name"><strong>{l.title}</strong><span>{done ? 'Com luz' : locked ? 'Acenda o anterior primeiro' : 'Sem luz'}</span></span>
              </>
              return <li key={l.id}>{locked ? <span className="lot-link locked">{body}</span> : <a className="lot-link" href={`#/predio/${l.id}`}>{body}</a>}</li>
            })}
          </ul>
        </section>
      ))}
      <footer>
        {!plain && <p>Cada janela é uma linha da tabela-verdade. Quando o prédio inteiro acerta, o circuito está correto.</p>}
        <p><a href="#/estudo">Usar em pesquisa ou em sala de aula</a></p>
      </footer>
    </main>
  )
}
