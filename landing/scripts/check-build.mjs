import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pages } from './page-meta.mjs'
import { gruposSemNome } from '../src/content/trava.ts'
for (const p of pages) {
  const html = await readFile(`dist/${p.file}`, 'utf8')
  assert.ok(html.includes(p.description), `Metadados antigos em ${p.path}`)
  assert.ok(html.includes(`property="og:description" content="${p.description}"`))
  assert.ok(html.includes(`name="twitter:description" content="${p.description}"`))
  assert.ok(!html.includes('<div id="root"></div>'), `Sem conteúdo em ${p.path}`)
  assert.match(html, /<div id="root" data-dia="\d{4}-\d{2}-\d{2}">/, `Sem o dia do build em ${p.path}`)
  assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `Um único <h1> em ${p.path}`)
  if (p.path === '/demo' || p.path === '/demo/executivo') {
    assert.doesNotMatch(html, /<link[^>]+href="[^"]*\/plano-[^"]+\.js"/, `Plano fixo antes de ler ?norma= em ${p.path}`)
  }
  assert.ok(html.includes('rel="modulepreload"'), `Sem modulepreload do pedaço da rota em ${p.path}`)
  // Uma só marca nas páginas da demo: a da barra lateral (no celular, a barra recolhida conta como a mesma).
  if (p.path !== '/') assert.equal(html.match(/M2\.5 28 13\.2 4h5\.1L7\.6 28z/g)?.length, 2, `Marca repetida em ${p.path}`)
  const chaves = { '/': ['Ver demonstração', '/demo/executivo', 'Lê uma norma da ANEEL e devolve o plano de ação', 'Ouvimos 9 profissionais do setor elétrico'], '/demo': ['3 decisões para esta semana', '← Visão executiva', 'Limpar filtros', 'Mostrando'], '/demo/inicio': ['Bem-vindo. Aqui você confere', 'Normas que a Athenix acompanha para você', 'Áreas com normas pendentes', 'Sistemas acoplados', 'Demonstração', 'Exportar tarefas para o SharePoint', 'Tire suas dúvidas', 'aria-current="page" class="menu-topico px-2">Home', 'href="/demo/executivo"', 'id="normas"', 'id="areas"', 'id="sistemas"', 'id="time"', 'aria-label="Menu da demonstração"', 'Demonstração com dados fictícios.</strong>', 'Conexão fictícia', 'Time fictício (exemplo)', 'Dados reais do plano gerado a partir da norma oficial.'], '/demo/executivo': ['Comece por', 'Plano completo →', 'distribuidora ilustrativa (não é empresa real)', 'Toque num item', 'por infração', 'se corrigir antes da fiscalização', 'preliminar = enquadramento sugerido pela IA, aguarda revisão humana · títulos resumidos por IA · não é parecer jurídico'] }[p.path]
  for (const c of chaves) assert.ok(html.includes(c), `Falta "${c}" em ${p.path}`)
  // Nunca "Grupo IV" sozinho na visão executiva: sempre "infração grave (Grupo IV)".
  if (p.path === '/demo/executivo') assert.deepEqual(gruposSemNome(html), [], 'Grupo sem o nome da gravidade')
  if (p.path === '/demo/executivo') {
    assert.equal([...html.matchAll(/aria-controls="painel"/g)].length, 5, 'cinco blocos clicáveis')
    assert.ok(html.includes('role="region"') && html.includes('aria-expanded="false"'))
    assert.ok(!/Como calculamos|Referência do setor|deveres identificados/.test(html), 'texto que sai da primeira tela')
    // Datas só no navegador, depois da montagem (hooks/useHoje): o build roda em UTC e noutro dia (erro 418 do React).
    assert.ok(!/vencida há|vence em \d|dias contados até \d|\d{2}\/\d{2}\/20\d{2}/.test(html), 'data no HTML pré-renderizado')
    const texto = html.replaceAll('<!-- -->', '')
    assert.ok(texto.includes('dias contados até hoje') && texto.includes('prazo contado com a data de hoje'), 'estado neutro das datas')
  }
  if (p.path === '/demo') assert.ok(html.includes('Não constitui parecer jurídico') && html.includes('Iniciativa em validação'))
  assert.ok(!/R\$\s*0(?:[,.]00)?\s+a\s+R\$/.test(html))
}
console.log(`HTML, metadados e pré-renderização conferidos nas ${pages.length} rotas`)
