import test from 'node:test'
import assert from 'node:assert/strict'
import { posicaoDica } from './dica.ts'

const janela = { width: 1000, height: 800 }
const dica = { width: 120, height: 30 }

test('acima e centrada quando cabe', () => {
  assert.deepEqual(posicaoDica({ top: 300, left: 400, width: 40, height: 40 }, dica, janela), { top: 262, left: 360, lado: 'acima' })
})

test('abaixo quando não cabe acima (perto do topo da janela)', () => {
  const p = posicaoDica({ top: 10, left: 400, width: 40, height: 40 }, dica, janela)
  assert.equal(p.lado, 'abaixo')
  assert.equal(p.top, 58)
})

test('presa às bordas da janela com margem', () => {
  assert.equal(posicaoDica({ top: 300, left: 0, width: 20, height: 20 }, dica, janela).left, 8)
  assert.equal(posicaoDica({ top: 300, left: 990, width: 10, height: 20 }, dica, janela).left, 1000 - 8 - 120)
})
