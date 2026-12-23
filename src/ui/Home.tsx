import { useEffect, useRef } from 'react'
import { DISTRICTS, LEVELS } from '../engine/levels'
import { activeSession, solvedLevels } from '../data/store'
import { mountCityRun, mountConfetti } from './cityRun'
import { mountScenes } from './scenes'

/** No modo estudo a ordem é fixa, para todos os participantes passarem pela mesma sequência. */
export const isLocked = (id: string) => {
  if (!activeSession()) return false
  const i = LEVELS.findIndex((l) => l.id === id)
  return i > 0 && !(LEVELS[i - 1].id in solvedLevels())
}

const ICONS = [
  ['...####...', '..#....#..', '.#..##..#.', '.#.#..#.#.', '.#..##..#.', '..#.##.#..', '...####...', '...####...', '....##....'],
  ['..####....', '.##..##...', '.#....#...', '.##..##...', '..####....', '...##.....', '...####...', '...##.....', '...####...'],
  ['......#...', '......##..', '.########.', '......##..', '..#...#...', '.##.......', '########..', '.##.......', '..#.......'],
  ['....##....', '....##....', '....##....', '.########.', '.########.', '....##....', '....##....', '....##....', '..........'],
].map((rows) => rows.flatMap((l, y) => [...l].map((c, x) => (c === '#' ? `M${x} ${y}h1.03v1.03h-1.03z` : ''))).join(''))

export function Home() {
  const root = useRef<HTMLElement>(null), city = useRef<HTMLCanvasElement>(null), confetti = useRef<HTMLCanvasElement>(null)
  const solved = solvedLevels()
  const session = activeSession()
  const next = LEVELS.find((l) => !(l.id in solved))
  const count = LEVELS.filter((l) => l.id in solved).length

  useEffect(() => {
    const done = solvedLevels()
    const off = [mountCityRun(city.current!, LEVELS.map((l) => l.id in done)), mountConfetti(confetti.current!), mountScenes(root.current!)]
    return () => off.forEach((f) => f())
  }, [])

  return (
    <main className="home" ref={root}>
      <header className="hero">
        <canvas ref={confetti} className="confetti" aria-hidden="true" />
        <h1>Cidade de Circuitos</h1>
        <p>{next ? 'A cidade ficou apagada. Ligue cabos, combine peças e acenda 16 prédios, até montar um pedaço de processador.' : 'Os 16 prédios têm luz. Volte a qualquer um e tente com menos peças.'}</p>
        {next && <a className="cta" href={`#/predio/${next.id}`}>{count ? `Continuar em ${next.title}` : 'Começar a jogar'}</a>}
        {session && <p className="study-note">Participação {session.code} em andamento. <a href="#/estudo">Ver ou encerrar</a></p>}
        <canvas ref={city} className="city" role="img" aria-label={`Eletricista corre pela cidade e acende os prédios por onde passa. ${count} de 16 já têm luz de vez.`} />
        <p className="jump">Toque na cena<span> ou aperte espaço</span> para pular</p>
      </header>

      <nav className="districts" aria-label="Bairros">
        {DISTRICTS.map((d, i) => {
          const done = d.levels.filter((l) => l.id in solved).length
          return (
            <button key={d.id} className={`card c${i}`} onClick={() => document.getElementById(d.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -14}deg`); e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`) }}
              onPointerLeave={(e) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') }}>
              <svg className="px" viewBox="0 0 10 9" aria-hidden="true"><path d={ICONS[i]} /></svg>
              <strong>{d.name}</strong>
              <span className="about">{d.about}</span>
              <span className="meter-bar" role="img" aria-label={`${done} de 4 prédios com luz`}>{d.levels.map((l) => <i key={l.id} className={l.id in solved ? 'on' : ''} />)}</span>
              <em>Ver prédios</em>
            </button>
          )
        })}
      </nav>

      {DISTRICTS.map((d, i) => (
        <section key={d.id} id={d.id} className={`district c${i}`} aria-labelledby={`${d.id}-t`}>
          <h2 id={`${d.id}-t`}>{d.name}</h2>
          <ul className="screens">
            {d.levels.map((l) => {
              const done = l.id in solved, locked = isLocked(l.id)
              const body = <><canvas data-scene={l.id} width="96" height="64" aria-hidden="true" /><strong>{l.title}</strong><span>{done ? 'Com luz' : locked ? 'Acenda o anterior primeiro' : 'Sem luz'}</span></>
              return <li key={l.id}>{locked ? <span className="screen locked">{body}</span> : <a className={`screen ${done ? 'done' : ''}`} href={`#/predio/${l.id}`}>{body}</a>}</li>
            })}
          </ul>
        </section>
      ))}
      <footer>
        {session?.group !== 'tabela' && <p>Cada janela é uma linha da tabela-verdade. Quando o prédio inteiro acerta, o circuito está correto.</p>}
        <p><a href="#/estudo">Usar em pesquisa ou em sala de aula</a></p>
      </footer>
    </main>
  )
}
