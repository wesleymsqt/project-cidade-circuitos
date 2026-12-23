import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/silkscreen/400.css'
import '@fontsource/silkscreen/700.css'
import '@fontsource-variable/outfit'
import './style.css'
import { levelText, onLang, t } from './i18n'
import { LEVELS } from './engine/levels'
import { Home, isLocked } from './ui/Home'
import { LevelScreen } from './ui/LevelScreen'
import { Study } from './ui/Study'

function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => { setHash(location.hash); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const [, refresh] = useState(0)
  useEffect(() => onLang(() => refresh((x) => x + 1)), [])
  const path = hash.replace(/^#\/?/, '').split('?')[0]
  const level = path.startsWith('predio/') ? LEVELS.find((l) => l.id === path.slice(7)) : undefined
  const open = level && !isLocked(level.id)
  useEffect(() => {
    document.title = open ? `${levelText(level).title} | Cidade de Circuitos` : path === 'estudo' ? `${t('Pesquisa', 'Research')} | Cidade de Circuitos` : 'Cidade de Circuitos'
  })
  if (open) return <LevelScreen key={level.id} level={level} />
  if (path === 'estudo') return <Study />
  return <Home />
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
