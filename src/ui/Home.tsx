import { useEffect, useRef } from 'react'
import { DISTRICTS, LEVELS } from '../engine/levels'
import { activeSession, solvedLevels } from '../data/store'
import { districtText, levelText, t } from '../i18n'
import { LangSwitch } from './LangSwitch'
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
        <LangSwitch />
        <h1 lang="pt-BR">Cidade de Circuitos</h1>
        <p>{next ? t('A cidade ficou apagada. Ligue cabos, combine peças e acenda 16 prédios, até montar um pedaço de processador.', 'The city went dark. Connect wires, combine pieces and light up 16 buildings, all the way to a piece of a processor.') : t('Os 16 prédios têm luz. Volte a qualquer um e tente com menos peças.', 'All 16 buildings have light. Go back to any of them and try using fewer pieces.')}</p>
        {next && <a className="cta" href={`#/predio/${next.id}`}>{count ? `${t('Continuar em', 'Continue at')} ${levelText(next).title}` : t('Começar a jogar', 'Start playing')}</a>}
        {session && <p className="study-note">{t('Participação', 'Session')} {session.code} {t('em andamento', 'in progress')}. <a href="#/estudo">{t('Ver ou encerrar', 'View or end it')}</a></p>}
        <canvas ref={city} className="city" role="img" aria-label={t(`Eletricista corre pela cidade e acende os prédios por onde passa. ${count} de 16 já têm luz de vez.`, `An electrician runs through the city, lighting up the buildings along the way. ${count} of 16 already have light for good.`)} />
        <p className="jump">{t('Toque na cena', 'Tap the scene')}<span>{t(' ou aperte espaço', ' or press space')}</span> {t('para pular', 'to jump')}</p>
      </header>

      <nav className="districts" aria-label={t('Bairros', 'Districts')}>
        {DISTRICTS.map((d, i) => {
          const done = d.levels.filter((l) => l.id in solved).length
          return (
            <button key={d.id} className={`card c${i}`} onClick={() => document.getElementById(d.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -14}deg`); e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`) }}
              onPointerLeave={(e) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') }}>
              <svg className="px" viewBox="0 0 10 9" aria-hidden="true"><path d={ICONS[i]} /></svg>
              <strong>{districtText(d).name}</strong>
              <span className="about">{districtText(d).about}</span>
              <span className="meter-bar" role="img" aria-label={t(`${done} de 4 prédios com luz`, `${done} of 4 buildings with light`)}>{d.levels.map((l) => <i key={l.id} className={l.id in solved ? 'on' : ''} />)}</span>
              <em>{t('Ver prédios', 'See buildings')}</em>
            </button>
          )
        })}
      </nav>

      {DISTRICTS.map((d, i) => (
        <section key={d.id} id={d.id} className={`district c${i}`} aria-labelledby={`${d.id}-t`}>
          <h2 id={`${d.id}-t`}>{districtText(d).name}</h2>
          <ul className="screens">
            {d.levels.map((l) => {
              const done = l.id in solved, locked = isLocked(l.id)
              const body = <><canvas data-scene={l.id} width="96" height="64" aria-hidden="true" /><strong>{levelText(l).title}</strong><span>{done ? t('Com luz', 'Lit') : locked ? t('Acenda o anterior primeiro', 'Light up the previous one first') : t('Sem luz', 'No light')}</span></>
              return <li key={l.id}>{locked ? <span className="screen locked">{body}</span> : <a className={`screen ${done ? 'done' : ''}`} href={`#/predio/${l.id}`}>{body}</a>}</li>
            })}
          </ul>
        </section>
      ))}
      <footer>
        {session?.group !== 'tabela' && <p>{t('Cada janela é uma linha da tabela-verdade. Quando o prédio inteiro acerta, o circuito está correto.', 'Each window is a row of the truth table. When the whole building is right, the circuit is correct.')}</p>}
        <p><a href="#/estudo">{t('Usar em pesquisa ou em sala de aula', 'Use it in research or in the classroom')}</a></p>
      </footer>
    </main>
  )
}
