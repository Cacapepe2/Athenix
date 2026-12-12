// node não carrega .tsx: o Vite (já instalado) compila o componente, com import.meta.glob, e o React renderiza no servidor.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { perguntasExibiveis, type FaqNorma } from '../../content/faq.ts'
import fixture from '../../content/fixtures/faq-fixture.json' with { type: 'json' }
import p1137 from '../../content/plano-rn1137.json' with { type: 'json' }

test('FaqDaNorma renderiza a fixture: títulos, rótulo, citação, link do dever e JSON-LD', async () => {
  const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false } })
  try {
    await vite.ssrLoadModule('/src/content/planos-ssr.ts') // registra os planos, como o entry-server.tsx
    const { FaqDaNorma } = await vite.ssrLoadModule('/src/components/plano/FaqNorma.tsx')
    const perguntas = perguntasExibiveis(fixture as FaqNorma, new Set(p1137.obrigacoes.map((o) => o.id)))
    const html = renderToString(createElement(FaqDaNorma, { norma: 'rn1137', dados: { rotulo: fixture.rotulo, perguntas } }))
    assert.match(html, /<h2[^>]*>Perguntas frequentes sobre esta norma<\/h2>/)
    assert.ok(html.includes(fixture.rotulo))
    assert.deepEqual([...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1]), perguntas.map((p) => p.pergunta))
    assert.match(html, /<blockquote[^>]*>“(<!-- -->)?\[fixture de teste\] trecho(<!-- -->)?”<\/blockquote>/)
    assert.match(html, /<a href="[^"]*#obrigacao-4bc7805026308769"[^>]*>Ver o dever/)
    const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1]
    assert.ok(ld && !ld.includes('<'))
    assert.equal(JSON.parse(ld)['@type'], 'FAQPage')
  } finally {
    await vite.close()
  }
})
