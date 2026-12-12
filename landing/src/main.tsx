import { StrictMode, type ReactNode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import { aplicarTema } from './tema'
import App, { isDemo, isExecutivo, isInicio } from './App'
import { hojeISO } from './content/datas'
import { carregarDetalhe, carregarPlanos, detalheDaRota, planosDaRota } from './content/carregar-planos'

aplicarTema()
const root = document.getElementById('root')!
const path = window.location.pathname
const iniciar = (demo?: ReactNode, executivo?: ReactNode, inicio?: ReactNode, home?: ReactNode) => {
  const app = (
    <StrictMode>
      <App path={path} home={home} demo={demo} executivo={executivo} inicio={inicio} />
    </StrictMode>
  )
  // Build de produção chega pré-renderizado (scripts/prerender.mjs): hidrata; em desenvolvimento, renderiza.
  // O HTML pré-renderizado (/demo e /demo/executivo) é o da RN 1.137: com ?norma= de outra norma, renderiza do zero (sem hidratar).
  // O plano completo (/demo) conta prazos até "hoje" em todo lugar: se o dia em São Paulo mudou desde o build
  // (data-dia), o HTML pré-renderizado já não confere e hidratar daria o erro 418 do React; renderiza do zero.
  // A home da demo (/demo/inicio) também: conta vencidas por área até hoje.
  // A executiva não precisa disso: as partes com data só aparecem depois da montagem (hooks/useHoje).
  const mesmoDia = !(isDemo(path) || isInicio(path)) || root.dataset.dia === hojeISO()
  if (root.hasChildNodes() && !window.location.search && mesmoDia) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
// Cada página é um pedaço à parte: o plano da demo (dados de 168 obrigações) não pesa na página inicial, nem o Motion das seções da inicial na demo.
// O prerender (scripts/prerender.mjs) põe modulepreload do pedaço de cada rota no HTML, para não esperar o index.js.
// Cada plano-<slug>.json também é um pedaço: antes da página (que lê o plano ao ser importada), só os que a rota mostra.
const { search } = window.location
const planos = carregarPlanos(planosDaRota(path, search)).then(() => Promise.all(detalheDaRota(path, search).map(carregarDetalhe)))
if (isInicio(path)) planos.then(() => import('./components/demo/InicioPage')).then(({ InicioPage }) => iniciar(undefined, undefined, <InicioPage />))
else if (isExecutivo(path)) planos.then(() => import('./components/executivo/ExecutivoPage')).then(({ ExecutivoPage }) => iniciar(undefined, <ExecutivoPage />))
else if (isDemo(path)) planos.then(() => import('./components/plano/PlanoPage')).then(({ PlanoPage }) => iniciar(<PlanoPage />))
else import('./Home').then(({ Home }) => iniciar(undefined, undefined, undefined, <Home />))
