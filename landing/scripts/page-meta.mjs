import { paginaDaNorma } from '../src/content/metadados.ts'

export const pages = [
  { path: '/', entry: 'src/site/Home.tsx', file: 'index.html', title: 'Athenix — Plano de ação das normas da ANEEL para distribuidoras', description: 'Lê uma norma da ANEEL e devolve o plano de ação: o que a distribuidora deve fazer, qual área, até quando e quanto pode custar não fazer, com o trecho exato da norma. Iniciativa em validação.' },
  { path: '/demo', entry: 'src/app/plano/PlanoPage.tsx', file: 'demo/index.html' },
  { path: '/demo/inicio', entry: 'src/app/demo/InicioPage.tsx', file: 'demo/inicio/index.html', title: 'Home da demo Athenix — normas reais, demonstração com dados fictícios de sistemas e time', description: 'Demonstração com dados fictícios de sistemas e time: as normas da ANEEL que a Athenix acompanha (dados reais do texto oficial), as áreas com obrigações vencidas ou a vencer e o acesso à visão executiva e ao plano completo. Em validação.' },
  { path: '/demo/executivo', entry: 'src/app/executivo/ExecutivoPage.tsx', file: 'demo/executivo/index.html' },
  { path: '/demo/entrar', entry: 'src/app/entrar/EntrarPage.tsx', file: 'demo/entrar/index.html', title: 'Entrar no Athenix', description: 'Entre no Athenix com Google, Microsoft ou um link no e-mail. Acesso só para e-mails convidados.' },
  { path: '/demo/resultados', entry: 'src/app/resultados/ResultadosPage.tsx', file: 'demo/resultados/index.html', title: 'Resultados da demo Athenix — o que a empresa já cumpriu', description: 'Obrigações das normas da ANEEL que o time já concluiu, agrupadas por compromisso (energia para as pessoas, meio ambiente, consumidor e transparência), com texto pronto para comunicação e a lista com os dispositivos. Em validação.' },
  { path: '/demo/tarefas', entry: 'src/app/tarefas/TarefasPage.tsx', file: 'demo/tarefas/index.html', title: 'Tarefas da demo Athenix — quem faz cada parte do plano', description: 'Quadro de tarefas da demonstração: cada card é um dever da distribuidora no plano gerado a partir da norma oficial da ANEEL. Atribua responsáveis e arraste entre etapas; time fictício, tudo fica no navegador. Em validação.' },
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
