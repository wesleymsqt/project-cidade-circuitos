import { activeSession } from '../data/store'
import { lang, setLang } from '../i18n'

export function LangSwitch() {
  if (activeSession()) return null
  return (
    <div className="lang" role="group" aria-label="Idioma / Language">
      <button lang="pt-BR" aria-label="Português" aria-pressed={lang() === 'pt'} onClick={() => setLang('pt')}>PT</button>
      <button lang="en" aria-label="English" aria-pressed={lang() === 'en'} onClick={() => setLang('en')}>EN</button>
    </div>
  )
}
