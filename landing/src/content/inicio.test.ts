import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adicionarIntegrante, AREAS_DO_TIME, areasPendentes, classeDoStatus, filtrarRadar, LIMITE_CAMPO, normasDaDemo, situacaoDaArea, statusGeral, type IndiceNormas, type RadarInlabs } from './inicio.ts'
import indice from './fixtures/normas-index.json' with { type: 'json' }
import radar from './fixtures/radar-inlabs.json' with { type: 'json' }
import p1137 from './plano-rn1137.json' with { type: 'json' }
import p1174 from './plano-ren1174.json' with { type: 'json' }

test('status geral dos sistemas acoplados', () => {
  assert.equal(statusGeral([true, true, true, true]), 'Ativo')
  assert.equal(statusGeral([true, false, true, true]), 'Algumas pendências')
  assert.equal(statusGeral([false, false, false, false]), 'Desativado')
})

test('cada status tem o seu selo pastel (verde, amarelo, vermelho)', () => {
  assert.equal(classeDoStatus('Ativo'), 'bg-status-ativo text-status-ativo-texto')
  assert.equal(classeDoStatus('Algumas pendências'), 'bg-status-pendente text-status-pendente-texto')
  assert.equal(classeDoStatus('Desativado'), 'bg-status-desativado text-status-desativado-texto')
})

test('normas: entrada do índice aparece na lista; resumo só com o rótulo do índice', () => {
  const l = normasDaDemo(indice as IndiceNormas, {})
  const falsa = l.find((n) => n.slug === 'fixture9999')!
  assert.equal(falsa.nome, '[fixture de teste] REN 9.999/2099')
  assert.equal(falsa.resumo, null)
  assert.deepEqual(l.find((n) => n.slug === 'rn1137')!.resumo, { texto: '[fixture de teste]', rotulo: 'Sugestão da IA' })
})

test('normas: sem índice, derivadas dos planos gerados, sem resumo', () => {
  const l = normasDaDemo(undefined, { './plano-rn1137.json': p1137, './plano-ren1174.json': p1174 } as never)
  assert.deepEqual(l.map((n) => n.slug), ['ren1174', 'rn1137'])
  assert.equal(l[1].deveres, p1137.resumo.aplicaveis)
  assert.ok(l.every((n) => n.resumo === null))
})

test('áreas pendentes cruzam área com vencidas, a vencer e recorrentes', () => {
  const a = areasPendentes([
    { area: 'TI', situacaoPrazo: 'vencida' }, { area: 'TI', situacaoPrazo: 'depois' }, { area: 'Jurídico', situacaoPrazo: '90dias' },
    { area: 'Regulatório', situacaoPrazo: 'recorrente' }, { area: 'Outra', situacaoPrazo: 'sem_prazo' },
  ])
  assert.deepEqual(a, [
    { area: 'TI', vencidas: 1, aVencer: 1, recorrentes: 0 },
    { area: 'Jurídico', vencidas: 0, aVencer: 1, recorrentes: 0 },
    { area: 'Regulatório', vencidas: 0, aVencer: 0, recorrentes: 1 },
  ])
  assert.equal(situacaoDaArea('TI', a), 'com pendência')
  assert.equal(situacaoDaArea('Jurídico', a), 'em iniciativa')
  assert.equal(situacaoDaArea('Outra', a), 'sem pendência')
})

test('radar: busca sem acento, mais recente primeiro', () => {
  const atos = (radar as RadarInlabs).atos
  assert.deepEqual(filtrarRadar(atos, '').map((a) => a.id), ['f2', 'f1'])
  assert.deepEqual(filtrarRadar(atos, 'DISTRIBUICAO').map((a) => a.id), ['f2'])
})

test('time: adicionar integrante valida nome, área, tamanho e repetidos (sem acento nem caixa)', () => {
  const area = AREAS_DO_TIME[0]
  const r = adicionarIntegrante([], { nome: '  Joana   Lima ', cargo: '', area })
  assert.deepEqual(r.lista, [{ nome: 'Joana Lima', cargo: 'Integrante', area }])
  assert.match(adicionarIntegrante(r.lista!, { nome: 'JOANA lima', cargo: 'x', area }).erro!, /já está/)
  assert.match(adicionarIntegrante([], { nome: 'ana ribeiro', cargo: 'x', area }).erro!, /já está/) // do time de exemplo
  assert.match(adicionarIntegrante([], { nome: 'Você', cargo: 'x', area }).erro!, /já está/)
  assert.match(adicionarIntegrante([], { nome: 'J', cargo: '', area }).erro!, /nome/)
  assert.match(adicionarIntegrante([], { nome: 'Joana', cargo: '', area: 'Inventada' }).erro!, /área/)
  assert.match(adicionarIntegrante([], { nome: 'x'.repeat(LIMITE_CAMPO + 1), cargo: '', area }).erro!, /caracteres/)
})
