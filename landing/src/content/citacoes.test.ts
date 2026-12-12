import test from 'node:test'
import assert from 'node:assert/strict'
import fontes from './fontes-publicas.json' with { type: 'json' }
import demo from './demo-rn1137.json' with { type: 'json' }
import { fontesDaHome, localizarCitacao } from './citacoes.ts'
import { demoNorm, obligations } from './demo.ts'

test('o recorte da página inicial acha as mesmas fontes que o JSON inteiro, e é bem menor', () => {
  const recorte = fontesDaHome(fontes, demo)
  const pares = [
    ...demoNorm.articles.map((a) => [demoNorm.sha256, a.text]),
    ...obligations.flatMap((o) => [[demoNorm.sha256, o.anchor], ...o.impact.framings.map((f) => [f.sha256, f.trecho])]),
  ]
  for (const [sha, trecho] of pares) assert.equal(localizarCitacao(recorte.citacoes, sha, trecho), localizarCitacao(fontes.citacoes, sha, trecho), trecho)
  assert.ok(pares.some(([sha, t]) => localizarCitacao(recorte.citacoes, sha, t)))
  assert.ok(JSON.stringify(recorte).length < JSON.stringify(fontes).length / 5)
})
