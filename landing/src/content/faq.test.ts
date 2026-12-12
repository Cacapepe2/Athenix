import { test } from 'node:test'
import assert from 'node:assert/strict'
import { faqJsonLd, perguntasExibiveis, type FaqNorma } from './faq.ts'
import fixture from './fixtures/faq-fixture.json' with { type: 'json' }
import p1137 from './plano-rn1137.json' with { type: 'json' }

const deveres = new Set(p1137.obrigacoes.map((o) => o.id))
const ps = perguntasExibiveis(fixture as FaqNorma, deveres)

test('pergunta sem citação com trecho conferido não é exibida', () => {
  assert.equal(ps.length, 2)
  assert.ok(ps.every((p) => p.citacoes.length && p.citacoes.every((c) => c.trecho.trim() && c.conferido)))
})

test('dever_id fora do plano vira null; o real fica', () => {
  assert.equal(ps[0].citacoes[0].dever_id, '4bc7805026308769')
  assert.deepEqual(ps[1].citacoes.map((c) => c.dever_id), [null])
})

test('JSON-LD FAQPage com as perguntas exibidas e "<" escapado', () => {
  const s = faqJsonLd(ps)
  assert.ok(!s.includes('<'))
  const j = JSON.parse(s)
  assert.equal(j['@type'], 'FAQPage')
  assert.equal(j.mainEntity.length, 2)
  assert.equal(j.mainEntity[0].acceptedAnswer.text, ps[0].resposta)
})
