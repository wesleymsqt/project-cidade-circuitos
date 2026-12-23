import { useState, type FormEvent } from 'react'
import { activeSession, allSessions, deleteStudyData, endSession, eventsOf, startSession, type Group } from '../data/store'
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
    startSession(String(new FormData(e.currentTarget).get('code')).toUpperCase(), linkGroup())
    location.hash = '#/'
  }
  return (
    <main className="study">
      <a href="#/" className="back">Voltar para a cidade</a>
      <h1>Pesquisa e sala de aula</h1>
      <p>No modo estudo, o jogo registra o que a pessoa faz em cada fase: peças, cabos, testes, dicas e tempo. Os dados ficam só neste navegador e saem dele apenas quando alguém baixa os arquivos.</p>

      {session ? (
        <section>
          <h2>Participação {session.code} em andamento</h2>
          <p>{eventsOf(session.id).length} ações registradas. Ao encerrar, o jogo volta ao modo livre.</p>
          <p className="buttons"><a className="cta" href="#/">Continuar jogando</a><button onClick={() => { endSession(); refresh((x) => x + 1) }}>Encerrar participação</button></p>
        </section>
      ) : (
        <section>
          <h2>Iniciar participação</h2>
          <form onSubmit={start}>
            <label htmlFor="code">Código do participante</label>
            <input id="code" name="code" required pattern="[A-Za-z0-9_\-]{1,20}" maxLength={20} autoComplete="off" aria-describedby="code-help" />
            <p id="code-help" className="help">Use letras e números, como P01. Não use nome, matrícula ou e-mail.</p>
            <label className="check"><input type="checkbox" required /> <span>Li o termo de consentimento do estudo e aceito que minhas ações no jogo sejam registradas. Posso parar quando quiser.</span></label>
            <button className="cta">Iniciar participação</button>
          </form>
        </section>
      )}

      <section>
        <h2>Dados deste navegador</h2>
        {sessions.length === 0 ? <p>Nenhuma participação registrada ainda.</p> : <>
          <p>{sessions.length === 1 ? '1 participação registrada' : `${sessions.length} participações registradas`}.</p>
          <p className="buttons"><button onClick={downloadCsv}>Baixar resumo (CSV)</button><button onClick={downloadJson}>Baixar eventos (JSON)</button>
            {!asking && <button onClick={() => setAsking(true)}>Apagar dados</button>}</p>
          {asking && <div className="confirm" role="alert"><p>Apagar todas as participações deste navegador? Baixe os arquivos antes, porque não dá para recuperar.</p>
            <p className="buttons"><button className="danger" onClick={() => { deleteStudyData(); setAsking(false); refresh((x) => x + 1) }}>Apagar tudo</button><button onClick={() => setAsking(false)}>Manter dados</button></p></div>}
        </>}
      </section>
    </main>
  )
}
