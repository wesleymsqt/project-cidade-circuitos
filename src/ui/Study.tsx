import { useState, type FormEvent } from 'react'
import { activeSession, allSessions, deleteStudyData, endSession, eventsOf, startSession, type Group } from '../data/store'
import { lang, t } from '../i18n'
import { LangSwitch } from './LangSwitch'
import { downloadCsv, downloadJson } from '../data/export'

const linkGroup = (): Group | null => {
  const g = new URLSearchParams(location.hash.split('?')[1]).get('grupo')
  return g === 'janelas' || g === 'tabela' ? g : null
}

export function Study() {
  const [, refresh] = useState(0)
  const [asking, setAsking] = useState(false)
  const session = activeSession()
  const sessions = allSessions()

  const start = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    startSession(String(new FormData(e.currentTarget).get('code')).toUpperCase(), linkGroup(), lang())
    location.hash = '#/'
  }
  return (
    <main className="study">
      <div className="top"><a href="#/" className="back">{t('Voltar para a cidade', 'Back to the city')}</a><LangSwitch /></div>
      <h1>{t('Pesquisa e sala de aula', 'Research and classroom')}</h1>
      <p>{t('No modo estudo, o jogo registra o que a pessoa faz em cada fase: peças, cabos, testes, dicas e tempo. Os dados ficam só neste navegador e saem dele apenas quando alguém baixa os arquivos.', 'In study mode, the game records what the person does in each level: pieces, wires, tests, hints and time. The data stays in this browser and only leaves it when someone downloads the files.')}</p>

      {session ? (
        <section>
          <h2>{t('Participação', 'Session')} {session.code} {t('em andamento', 'in progress')}</h2>
          <p>{eventsOf(session.id).length} {t('ações registradas. Ao encerrar, o jogo volta ao modo livre.', 'actions recorded. When you end the session, the game goes back to free play.')}</p>
          <p className="buttons"><a className="cta" href="#/">{t('Continuar jogando', 'Keep playing')}</a><button onClick={() => { endSession(); refresh((x) => x + 1) }}>{t('Encerrar participação', 'End session')}</button></p>
        </section>
      ) : (
        <section>
          <h2>{t('Iniciar participação', 'Start session')}</h2>
          <form onSubmit={start}>
            <label htmlFor="code">{t('Código do participante', 'Participant code')}</label>
            <input id="code" name="code" required pattern="[A-Za-z0-9_\-]{1,20}" maxLength={20} autoComplete="off" aria-describedby="code-help" />
            <p id="code-help" className="help">{t('Use letras e números, como P01. Não use nome, matrícula ou e-mail.', 'Use letters and numbers, such as P01. Do not use a name, student ID or email.')}</p>
            <label className="check"><input type="checkbox" required /> <span>{t('Li o termo de consentimento do estudo e aceito que minhas ações no jogo sejam registradas. Posso parar quando quiser.', 'I have read the study consent form and agree to my actions in the game being recorded. I can stop at any time.')}</span></label>
            <button className="cta">{t('Iniciar participação', 'Start session')}</button>
          </form>
        </section>
      )}

      <section>
        <h2>{t('Dados deste navegador', 'Data in this browser')}</h2>
        {sessions.length === 0 ? <p>{t('Nenhuma participação registrada ainda.', 'No sessions recorded yet.')}</p> : <>
          <p>{sessions.length === 1 ? t('1 participação registrada', '1 session recorded') : `${sessions.length} ${t('participações registradas', 'sessions recorded')}`}.</p>
          <p className="buttons"><button onClick={downloadCsv}>{t('Baixar resumo (CSV)', 'Download summary (CSV)')}</button><button onClick={downloadJson}>{t('Baixar eventos (JSON)', 'Download events (JSON)')}</button>
            {!asking && <button onClick={() => setAsking(true)}>{t('Apagar dados', 'Delete data')}</button>}</p>
          {asking && <div className="confirm" role="alert"><p>{t('Apagar todas as participações deste navegador? Baixe os arquivos antes, porque não dá para recuperar.', 'Delete every session in this browser? Download the files first, because this cannot be undone.')}</p>
            <p className="buttons"><button className="danger" onClick={() => { deleteStudyData(); setAsking(false); refresh((x) => x + 1) }}>{t('Apagar tudo', 'Delete everything')}</button><button onClick={() => setAsking(false)}>{t('Manter dados', 'Keep data')}</button></p></div>}
        </>}
      </section>
    </main>
  )
}
