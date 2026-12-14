import test from 'node:test'
import assert from 'node:assert/strict'
import { abertasPorPessoa, atribuir, codigoIssue, colunaDe, comFeitas, feitasDaNorma, lerQuadro, mover, quadroDeExemplo, type Quadro } from './quadro.ts'
import { blocosDoPlano } from './filtros.ts'
import { HOJE, SIM_INICIAL } from './plano.ts'
import { TIME } from './inicio.ts'

test('sem responsável a issue fica em Pendentes; concluída vale com ou sem responsável', () => {
  const q: Quadro = { 'rn1137:a': { responsavel: null, etapa: 'andamento' }, 'rn1137:b': { responsavel: 'Ana', etapa: 'revisao' }, 'rn1137:c': { responsavel: null, etapa: 'concluida' } }
  assert.equal(colunaDe(q, 'rn1137:a'), 'pendente')
  assert.equal(colunaDe(q, 'rn1137:b'), 'revisao')
  assert.equal(colunaDe(q, 'rn1137:c'), 'concluida')
  assert.equal(colunaDe(q, 'rn1137:nunca-visto'), 'pendente')
})

test('arrastar: para Pendentes tira o responsável; para uma etapa sem responsável, atribui a quem moveu', () => {
  let r = mover({}, 'rn1137:a', 'andamento', 'Você')
  assert.deepEqual(r, { quadro: { 'rn1137:a': { responsavel: 'Você', etapa: 'andamento' } }, atribuiu: true })
  r = mover(r.quadro, 'rn1137:a', 'revisao', 'Outra')
  assert.equal(r.quadro['rn1137:a'].responsavel, 'Você')
  assert.equal(r.atribuiu, false)
  r = mover(r.quadro, 'rn1137:a', 'pendente', 'Você')
  assert.equal(colunaDe(r.quadro, 'rn1137:a'), 'pendente')
  assert.equal(r.quadro['rn1137:a'].responsavel, null)
  assert.equal(mover({}, 'rn1137:z', 'concluida', 'Você').atribuiu, false) // concluir não atribui ninguém
})

test('trocar o responsável; sem ninguém volta para Pendentes', () => {
  const q = atribuir({}, 'rn1137:a', 'Ana Ribeiro')
  assert.equal(colunaDe(q, 'rn1137:a'), 'a-fazer')
  assert.equal(colunaDe(atribuir(q, 'rn1137:a', null), 'rn1137:a'), 'pendente')
})

test('contagem por pessoa só conta as abertas', () => {
  const q: Quadro = { 'x:1': { responsavel: 'Ana', etapa: 'a-fazer' }, 'x:2': { responsavel: 'Ana', etapa: 'concluida' }, 'x:3': { responsavel: 'Ana', etapa: 'revisao' }, 'x:4': { responsavel: null, etapa: 'a-fazer' } }
  assert.deepEqual([...abertasPorPessoa(q)], [['Ana', 2]])
})

test('exemplo: até 3 issues da área de cada pessoa, sem repetir issue, e o resto em Pendentes', () => {
  const blocos = blocosDoPlano(SIM_INICIAL, 'preliminar', HOJE)
  const q = quadroDeExemplo(blocos, TIME)
  const por = abertasPorPessoa(q)
  for (const p of TIME) assert.ok((por.get(p.nome) ?? 0) <= 3, p.nome)
  assert.ok([...por.values()].reduce((a, b) => a + b, 0) > 0)
  for (const [k, e] of Object.entries(q)) assert.equal(blocos.find((b) => `${b.norma}:${b.id}` === k)?.area, TIME.find((p) => p.nome === e.responsavel)?.area)
  assert.ok(blocos.some((b) => colunaDe(q, `${b.norma}:${b.id}`) === 'pendente'))
  assert.deepEqual(quadroDeExemplo(blocos, TIME), q) // determinístico (pré-renderização)
})

test('ler o quadro guardado: formato estranho é ignorado', () => {
  assert.equal(lerQuadro('não é json'), null)
  assert.equal(lerQuadro('[1]'), null)
  assert.deepEqual(lerQuadro(JSON.stringify({ 'rn1137:a': { responsavel: 'Ana', etapa: 'revisao' }, 'rn1137:b': { etapa: 'pendente' }, lixo: { etapa: 'a-fazer' }, 'rn1137:c': { responsavel: '', etapa: 'concluida' } })),
    { 'rn1137:a': { responsavel: 'Ana', etapa: 'revisao' }, 'rn1137:c': { responsavel: null, etapa: 'concluida' } })
})

test('concluída liga com "marcar como feita" do plano, nos dois sentidos', () => {
  const q: Quadro = { 'rn1137:a': { responsavel: 'Ana', etapa: 'concluida' }, 'ren1174:b': { responsavel: null, etapa: 'concluida' }, 'rn1137:c': { responsavel: 'Ana', etapa: 'andamento' } }
  assert.deepEqual(feitasDaNorma(q, 'rn1137'), ['a'])
  const r = comFeitas(q, 'rn1137', ['c', 'd'])
  assert.deepEqual(r['rn1137:c'], { responsavel: 'Ana', etapa: 'concluida' })
  assert.equal(colunaDe(r, 'rn1137:d'), 'concluida')
})

test('código curto da issue', () => {
  assert.equal(codigoIssue('rn1137', 11), 'RN1137-012')
})
