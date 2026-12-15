import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { Home } from './site/Home'
import { PlanoPage } from './app/plano/PlanoPage'
import { ExecutivoPage } from './app/executivo/ExecutivoPage'
import { InicioPage } from './app/demo/InicioPage'
import { TarefasPage } from './app/tarefas/TarefasPage'
import { EntrarPage } from './app/entrar/EntrarPage'
import { ResultadosPage } from './app/resultados/ResultadosPage'

/** O dia (America/Sao_Paulo) em que o HTML foi pré-renderizado; o /demo só hidrata se ainda for esse dia. */
export { HOJE as diaDoBuild } from './content/plano'

/** HTML estático da página, para buscadores e prévias de link; o navegador hidrata em main.tsx. */
export function render(path = "/"): string {
  return renderToString(
    <StrictMode>
      <App path={path} home={<Home />} demo={<PlanoPage />} executivo={<ExecutivoPage />} inicio={<InicioPage />} tarefas={<TarefasPage />} resultados={<ResultadosPage />} entrar={<EntrarPage />} />
    </StrictMode>,
  )
}
