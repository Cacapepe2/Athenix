import { StrictMode, type ReactNode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import { aplicarTema } from './tema'
import App, { isDemo, isEntrar, isExecutivo, isInicio, isResultados, isTarefas } from './App'
import { hojeISO } from './content/datas'

aplicarTema()
const root = document.getElementById('root')!
const path = window.location.pathname
const iniciar = (demo?: ReactNode, executivo?: ReactNode, inicio?: ReactNode, home?: ReactNode, tarefas?: ReactNode, entrar?: ReactNode, resultados?: ReactNode) => {
  const app = (
    <StrictMode>
      <App path={path} home={home} demo={demo} executivo={executivo} inicio={inicio} tarefas={tarefas} resultados={resultados} entrar={entrar} />
    </StrictMode>
  )
  // Build de produção chega pré-renderizado (scripts/prerender.mjs): hidrata; em desenvolvimento, renderiza.
  // As três telas da demo mostram prazos calculados no build. Se o dia mudou, renderiza de novo.
  const mesmoDia = !(isDemo(path) || isInicio(path) || isExecutivo(path) || isTarefas(path) || isResultados(path) || isEntrar(path)) || root.dataset.dia === hojeISO()
  if (root.hasChildNodes() && !window.location.search && mesmoDia) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
// Cada página é um pedaço à parte: o plano da demo (dados de 168 obrigações) não pesa na página inicial, nem o Motion das seções da inicial na demo.
// O prerender (scripts/prerender.mjs) põe modulepreload do pedaço de cada rota no HTML, para não esperar o index.js.
if (isEntrar(path)) import('./app/entrar/EntrarPage').then(({ EntrarPage }) => iniciar(undefined, undefined, undefined, undefined, undefined, <EntrarPage />))
else if (isResultados(path)) import('./app/resultados/ResultadosPage').then(({ ResultadosPage }) => iniciar(undefined, undefined, undefined, undefined, undefined, undefined, <ResultadosPage />))
else if (isTarefas(path)) import('./app/tarefas/TarefasPage').then(({ TarefasPage }) => iniciar(undefined, undefined, undefined, undefined, <TarefasPage />))
else if (isInicio(path)) import('./app/demo/InicioPage').then(({ InicioPage }) => iniciar(undefined, undefined, <InicioPage />))
else if (isExecutivo(path)) import('./app/executivo/ExecutivoPage').then(({ ExecutivoPage }) => iniciar(undefined, <ExecutivoPage />))
else if (isDemo(path)) import('./app/plano/PlanoPage').then(({ PlanoPage }) => iniciar(<PlanoPage />))
else import('./site/Home').then(({ Home }) => iniciar(undefined, undefined, undefined, <Home />))
