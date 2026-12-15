import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { paginasEstaticas as pages } from './page-meta.mjs'
import { gruposSemNome } from '../src/content/trava.ts'
const { routes } = JSON.parse(await readFile('vercel.json', 'utf8'))
const sitemap = await readFile('dist/sitemap.xml', 'utf8')
for (const p of pages) {
  assert.ok(sitemap.includes(`<loc>https://athenix-two.vercel.app${p.url}</loc>`), p.url)
  // Os HTMLs padrão já existem no disco. Só uma rota prioritária deve substituí-los.
  for (const path of new Set([p.path, p.path + '/'])) {
    const query = new URL(p.url, 'https://athenix-two.vercel.app').searchParams
    const regra = routes.find(r => new RegExp(r.src).test(path) &&
      r.has.every(h => h.type === 'query' && h.value === query.get(h.key)))
    if (p.url === p.path) assert.equal(regra, undefined, p.url)
    else {
      assert.equal(regra?.override, true, p.url)
      assert.equal(regra.dest, '/' + p.file, p.url)
    }
  }
  const html = await readFile(`dist/${p.file}`, 'utf8')
  assert.ok(html.includes(`rel="canonical" href="https://athenix-two.vercel.app${p.url}"`))
  assert.ok(html.includes(`<title>${p.title}</title>`))
  if (p.path === '/') {
    const texto = html.replace(/<[^>]+>/g, '')
    assert.ok(texto.includes('Da norma da ANEEL ao plano de ação da sua distribuidora.'))
    assert.equal(texto.split('Cinco movimentos entre a norma e a decisão').length, 2)
    assert.doesNotMatch(texto, /Vencido desde [\d/]+ \(\d+ dias/)
    const { resumo: r } = JSON.parse(await readFile('src/content/plano-rn1137.json', 'utf8'))
    assert.ok(texto.includes(`Dos ${r.identificadas} itens identificados, ${r.aplicaveis} são obrigações da distribuidora, ${r.fora_do_perfil} vale só para transmissoras e ${r.outros_dispositivos} são outros dispositivos.`))
  }
  if (p.slug === 'ren1176') assert.doesNotMatch(html, /As distribuidoras devem ser utilizados/)
  if (p.rotulo) {
    const body = html.split('<body')[1].replaceAll('<!-- -->', '')
    assert.ok(body.includes(p.path === '/demo' ? 'texto oficial da ' + p.rotulo : 'Visão executiva · ' + p.rotulo), p.url)
  }
  assert.ok(html.includes(p.description), `Metadados antigos em ${p.path}`)
  assert.ok(html.includes(`property="og:description" content="${p.description}"`))
  assert.ok(html.includes(`name="twitter:description" content="${p.description}"`))
  assert.ok(!html.includes('<div id="root"></div>'), `Sem conteúdo em ${p.path}`)
  assert.match(html, /<div id="root" data-dia="\d{4}-\d{2}-\d{2}">/, `Sem o dia do build em ${p.path}`)
  assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `Um único <h1> em ${p.path}`)
  assert.ok(html.includes('rel="modulepreload"'), `Sem modulepreload do pedaço da rota em ${p.path}`)
  // Uma só marca nas páginas da demo: a da barra do topo.
  if (p.path !== '/') assert.equal(html.match(/M2\.5 28 13\.2 4h5\.1L7\.6 28z/g)?.length, 1, `Marca repetida em ${p.path}`)
  const chaves = { '/': ['Ver demonstração', '/demo/executivo', 'Lê uma norma da ANEEL e devolve o plano de ação', 'Ouvimos 10 profissionais do setor elétrico por formulário', 'href="https://docs.google.com/forms/d/e/', 'Ver formulário da pesquisa'], '/demo': ['3 decisões para esta semana', '>Site</span></a>', 'Limpar filtros', 'Mostrando'], '/demo/inicio': ['Bem-vindo. Aqui você confere', 'Normas que a Athenix acompanha para você', 'Áreas com normas pendentes', 'Sistemas acoplados', 'Demonstração', 'Exportar tarefas para o SharePoint', 'Tire suas dúvidas', 'aria-current="page" title="Home" class="menu-topico', 'href="/demo/executivo"', 'id="normas"', 'id="areas"', 'id="sistemas"', 'id="time"', 'aria-label="Menu da demonstração"', 'Conexão fictícia', 'Seu time', 'Adicionar integrante', 'acessando agora', 'Dados reais do plano gerado a partir da norma oficial.'], '/demo/entrar': ['Continuar com Google', 'Continuar com Microsoft', 'E-mail de trabalho', 'Acesso só para e-mails convidados'], '/demo/resultados': ['O que sua empresa já cumpriu', 'Pessoas com energia', 'Meio ambiente', 'Respeito ao consumidor', 'Transparência', 'Para comunicação', 'Baixar lista com dispositivos (CSV)', 'não é certificação da ANEEL', 'aria-current="page" title="Resultados"'], '/demo/tarefas': ['Quem faz o quê', 'Pendentes', 'Em andamento', 'Concluídas', 'sem responsável', 'aria-current="page" title="Tarefas"', 'draggable="true"'], '/demo/executivo': ['Comece por', 'Plano completo →', 'distribuidora ilustrativa (não é empresa real)', 'Toque num item', 'por infração', 'se corrigir antes da fiscalização', 'preliminar = enquadramento sugerido pela IA, aguarda revisão humana · títulos resumidos por IA · não é parecer jurídico'] }[p.path]
  for (const c of chaves) assert.ok(html.includes(c), `Falta "${c}" em ${p.path}`)
  // Nunca "Grupo IV" sozinho na visão executiva: sempre "infração grave (Grupo IV)".
  if (p.path === '/demo/executivo') assert.deepEqual(gruposSemNome(html), [], 'Grupo sem o nome da gravidade')
  if (p.path === '/demo/executivo') {
    assert.equal([...html.matchAll(/aria-controls="painel"/g)].length, 5, 'cinco blocos clicáveis')
    assert.ok(html.includes('role="region"') && html.includes('aria-expanded="false"'))
    assert.ok(!/Como calculamos|Referência do setor|deveres identificados/.test(html), 'texto que sai da primeira tela')
    assert.match(html.replaceAll('<!-- -->', ''), /dias contados até \d{2}\/\d{2}\/\d{4}/)
  }
  if (p.path === '/demo') assert.ok(html.includes('Não constitui parecer jurídico') && html.includes('Iniciativa em validação'))
  assert.ok(!/R\$\s*0(?:[,.]00)?\s+a\s+R\$/.test(html))
}
console.log(`HTML, metadados e pré-renderização conferidos nas ${pages.length} rotas`)
