import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { carregarFeitas, conteudoDoPasso, diferencaRota, ondeEstou, ordenarRota, salvarFeitas, type Gps } from './rota.ts'
import { planos } from './plano.ts'
import type { Obrigacao } from './plano.ts'
import type { Armazem } from './respostas.ts'

// Obrigação mínima: só o que a ordem lê (situação, grupo identificado, prazo e posição no texto).
const ob = (id: string, situacao: Obrigacao['situacao'], grupo: string | null, data: string | null, unidade: string) =>
  ({ id, situacao, grupo, faixa: grupo ? { grupos: [grupo], teto_grupo_pct: 1, teto_legal_pct: null } : null, faixa_preliminar: null, ia: null, prazo: { data }, unidade }) as unknown as Obrigacao

test('rota: vencidas, depois grupo mais grave, depois prazo mais próximo, empate pela ordem na norma', () => {
  const os = [
    ob('depoisV', 'depois', 'V', '2027-05-01', 'u0001'),
    ob('vencI', 'vencida', 'I', '2026-01-01', 'u0002'),
    ob('vencIV', 'vencida', 'IV', '2026-03-01', 'u0003'),
    ob('perto', '90dias', 'III', '2027-01-10', 'u0004'),
    ob('longe', 'depois', 'III', '2027-09-01', 'u0005'),
    ob('semGrupo', '90dias', null, '2026-12-20', 'u0006'),
    ob('empateB', 'recorrente', 'II', null, 'u0008'),
    ob('empateA', 'recorrente', 'II', null, 'u0007'),
  ]
  assert.deepEqual(ordenarRota(os).map((o) => o.id), ['vencIV', 'vencI', 'depoisV', 'perto', 'longe', 'empateA', 'empateB', 'semGrupo'])
  assert.deepEqual(ordenarRota(os, ['vencIV', 'depoisV']).map((o) => o.id).slice(0, 2), ['vencI', 'perto'], 'feitas saem da rota')
})

test('rota da norma real: vencidas antes de qualquer outra', () => {
  const r = ordenarRota(planos.rn1137.obrigacoes)
  assert.ok(r.slice(0, r.filter((o) => o.situacao === 'vencida').length).every((o) => o.situacao === 'vencida'))
  assert.equal(r.length, planos.rn1137.obrigacoes.length)
})

test('diferença: o que entrou e o que saiu', () => {
  assert.deepEqual(diferencaRota(['a', 'b', 'c'], ['b', 'c', 'd']), { entraram: ['d'], sairam: ['a'] })
  assert.deepEqual(diferencaRota(['a'], ['a']), { entraram: [], sairam: [] })
})

test('você está aqui: feitas, vencidas e em dia somam o total', () => {
  const os = [ob('a', 'vencida', null, '2026-01-01', 'u1'), ob('b', 'vencida', null, '2026-01-01', 'u2'), ob('c', 'depois', null, '2027-01-01', 'u3')]
  assert.deepEqual(ondeEstou(os, ['a']), { emDia: 1, vencidas: 1, feitas: 1 })
})

test('feitas: só no navegador; storage com erro ou lixo vira lista vazia', () => {
  const mem = new Map<string, string>()
  const a: Armazem = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) }
  assert.ok(salvarFeitas(a, 'rn1137', ['x']))
  assert.deepEqual(carregarFeitas(a, 'rn1137'), ['x'])
  assert.deepEqual(carregarFeitas(a, 'ren1174'), [])
  mem.set('athenix:feitas:v1:rn1137', '{ruim')
  assert.deepEqual(carregarFeitas(a, 'rn1137'), [])
  assert.deepEqual(carregarFeitas({ getItem: () => { throw new Error('SecurityError') }, setItem() {} }, 'rn1137'), [])
  assert.equal(salvarFeitas(null, 'rn1137', []), false)
})

test('card do passo: GPS com rótulo e âncora; sem GPS para o dever, o que o plano já tem', () => {
  const gps = JSON.parse(readFileSync(new URL('./fixtures/gps-fixture.json', import.meta.url), 'utf-8')) as Gps
  const p = planos.rn1137
  const comGps = conteudoDoPasso(p, p.obrigacoes.find((o) => o.id === '4bc7805026308769')!, gps)
  assert.equal(comGps.origem, 'gps')
  if (comGps.origem === 'gps') {
    assert.equal(comGps.rotulo, 'Sugestão da IA, aguarda revisão humana')
    assert.deepEqual(comGps.passos.map((x) => x.n), [1, 2], 'passos em ordem de n')
    assert.equal(comGps.ancora.dispositivo, 'item 103')
  }
  const outra = p.obrigacoes.find((o) => !(o.id in gps.deveres) && o.recomendacoes.length)!
  const semGps = conteudoDoPasso(p, outra, gps)
  assert.equal(semGps.origem, 'plano')
  if (semGps.origem === 'plano') assert.equal(semGps.recomendamos[0], outra.recomendacoes[0].acao)
  assert.equal(conteudoDoPasso(p, outra, null).origem, 'plano')
})

test('a fixture do GPS nunca entra na produção', () => {
  for (const arq of ['../components/plano/Caminho.tsx', '../components/executivo/ExecutivoPage.tsx'])
    assert.doesNotMatch(readFileSync(new URL(arq, import.meta.url), 'utf-8'), /fixtures?\//)
})
