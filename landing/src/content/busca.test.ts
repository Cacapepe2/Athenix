import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buscarNaNorma } from './busca.ts'
import p1137 from './plano-rn1137.json' with { type: 'json' }

const d = (id: string, titulo_completo: string, trecho: string | null, contexto = '') => ({ id, titulo_completo, contexto, trecho })

test('sem acento nem caixa, palavras curtas ignoradas, mais palavras primeiro', () => {
  const ds = [d('a', 'Publicar plano', 'O PLANO de contingência'), d('b', 'Outra coisa', 'manejo da vegetação e do plano'), d('c', 'Nada', 'sem relação')]
  assert.deepEqual(buscarNaNorma(ds, 'vegetacao de plano').map((o) => o.id), ['b', 'a'])
  assert.deepEqual(buscarNaNorma(ds, 'de e o'), [])
  assert.deepEqual(buscarNaNorma(ds, 'xyzw'), [])
})

test('nunca devolve dever sem trecho citado', () => {
  const ds = [d('a', 'plano de poda', null), d('b', 'plano de poda', '  '), d('c', 'outro', 'poda')]
  assert.deepEqual(buscarNaNorma(ds, 'poda plano').map((o) => o.id), ['c'])
})

test('no plano real: até 3 resultados, todos com trecho', () => {
  const r = buscarNaNorma(p1137.obrigacoes, 'plano de contingência')
  assert.equal(r.length, 3)
  assert.ok(r.every((o) => o.trecho?.trim()))
})
