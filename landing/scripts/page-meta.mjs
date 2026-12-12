import { paginaDaNorma } from '../src/content/metadados.ts'

export const pages = [
  { path: '/', entry: 'src/Home.tsx', file: 'index.html', title: 'Athenix — Plano de ação das normas da ANEEL para distribuidoras', description: 'Lê uma norma da ANEEL e devolve o plano de ação: o que a distribuidora deve fazer, qual área, até quando e quanto pode custar não fazer, com o trecho exato da norma. Iniciativa em validação.' },
  { path: '/demo', entry: 'src/components/plano/PlanoPage.tsx', file: 'demo/index.html' },
  { path: '/demo/inicio', entry: 'src/components/demo/InicioPage.tsx', file: 'demo/inicio/index.html', title: 'Home da demo Athenix — normas reais, demonstração com dados fictícios de sistemas e time', description: 'Demonstração com dados fictícios de sistemas e time: as normas da ANEEL que a Athenix acompanha (dados reais do texto oficial), as áreas com obrigações vencidas ou a vencer e o acesso à visão executiva e ao plano completo. Em validação.' },
  { path: '/demo/executivo', entry: 'src/components/executivo/ExecutivoPage.tsx', file: 'demo/executivo/index.html' },
]

export const paginasEstaticas = pages.flatMap((p) => {
  if (p.title) return [{ ...p, url: p.path }]
  const nome = p.path === '/demo' ? 'plano' : 'executivo'
  return Object.entries({ rn1137: 'RN 1.137/2025', ren1174: 'REN 1.174/2026', ren1176: 'REN 1.176/2026' })
    .map(([slug, rotulo]) => ({
      ...p, ...paginaDaNorma(p.path, slug, rotulo), slug, rotulo,
      file: slug === 'rn1137' ? p.file : `normas/${slug}/${nome}.html`,
    }))
})
