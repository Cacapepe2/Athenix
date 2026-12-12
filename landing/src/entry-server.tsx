import './content/planos-ssr' // antes de tudo: os planos precisam estar registrados quando content/plano.ts avaliar
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { Home } from './Home'
import { PlanoPage } from './components/plano/PlanoPage'
import { ExecutivoPage } from './components/executivo/ExecutivoPage'
import { InicioPage } from './components/demo/InicioPage'

/** O dia (America/Sao_Paulo) em que o HTML foi pré-renderizado; o /demo só hidrata se ainda for esse dia. */
export { HOJE as diaDoBuild } from './content/plano'
/** Planos de cada rota: o prerender põe modulepreload deles (o mesmo critério de main.tsx). */
export { planosDaRota } from './content/carregar-planos'

/** HTML estático da página, para buscadores e prévias de link; o navegador hidrata em main.tsx. */
export function render(path = "/"): string {
  return renderToString(
    <StrictMode>
      <App path={path} home={<Home />} demo={<PlanoPage />} executivo={<ExecutivoPage />} inicio={<InicioPage />} />
    </StrictMode>,
  )
}
