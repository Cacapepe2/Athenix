import test from 'node:test'
import assert from 'node:assert/strict'
import { compromissoDe, COMPROMISSOS, fraseDoCompromisso, compromisso, quadroComExemplo, resultados, resultadosCsv, textoParaComunicacao, totalFeitas } from './resultados.ts'
import { blocosDoPlano } from './filtros.ts'
import { HOJE, SIM_INICIAL } from './plano.ts'
import { NORMAS } from './executivo.ts'
import { chaveIssue, type Quadro } from './quadro.ts'

const blocos = blocosDoPlano(SIM_INICIAL, 'preliminar', HOJE)
const temas = new Map<string, string | null>(NORMAS.flatMap((n) => n.dados.obrigacoes.map((o) => [`${n.id}:${o.id}`, o.tema] as const)))
const temaDe = (b: { norma: string; id: string }) => temas.get(`${b.norma}:${b.id}`) ?? null

test('classificação por regra: área de meio ambiente, tema conhecido, palavras do texto; o resto é consumidor', () => {
  assert.equal(compromissoDe({ area: 'TI/Sistemas', tema: 'manejo', titulo: 'x' }), 'meio-ambiente')
  assert.equal(compromissoDe({ area: 'TI/Sistemas', tema: 'contingencia', titulo: 'x' }), 'energia')
  assert.equal(compromissoDe({ area: 'Regulatório', tema: 'poder_publico', titulo: 'x' }), 'transparencia')
  assert.equal(compromissoDe({ area: 'Meio Ambiente/Arborização', tema: 'outros', titulo: 'x' }), 'meio-ambiente')
  assert.equal(compromissoDe({ area: 'TI/Sistemas', tema: 'outros', titulo: 'Monitoramento de eventos climáticos' }), 'energia')
  assert.equal(compromissoDe({ area: 'Regulatório', tema: 'capítulo_v_5', titulo: 'Encaminhar à ANEEL as informações' }), 'transparencia')
  assert.equal(compromissoDe({ area: 'Operação/Manutenção', tema: 'capítulo_ii_1', titulo: 'Substituição de medição sem obras' }), 'consumidor')
  assert.equal(compromissoDe({ area: 'Regulatório', tema: 'capítulo_ii_1', titulo: 'Sem cobrança na migração regular' }), 'consumidor')
})

test('toda obrigação das normas cai em um compromisso, e as 20 de meio ambiente da RN 1.137 ficam juntas', () => {
  const r = resultados(blocos, {}, temaDe)
  assert.equal(r.reduce((s, x) => s + x.total, 0), blocos.length)
  assert.deepEqual(r.map((x) => x.compromisso.id), COMPROMISSOS.map((c) => c.id))
  const ambiente = blocos.filter((b) => b.norma === 'rn1137' && b.area.startsWith('Meio Ambiente'))
  for (const b of ambiente) assert.equal(compromissoDe({ area: b.area, tema: temaDe(b), titulo: b.titulo, frase: b.frase }), 'meio-ambiente')
  assert.equal(totalFeitas(r), 0)
})

test('só conta o que está concluído no quadro (com ou sem responsável)', () => {
  const [a, b, c] = blocos
  const q: Quadro = { [chaveIssue(a)]: { responsavel: 'Ana', etapa: 'concluida' }, [chaveIssue(b)]: { responsavel: null, etapa: 'concluida' }, [chaveIssue(c)]: { responsavel: 'Ana', etapa: 'revisao' } }
  const r = resultados(blocos, q, temaDe)
  assert.equal(totalFeitas(r), 2)
  const feitas = r.flatMap((x) => x.feitas)
  assert.deepEqual(feitas.map((f) => f.responsavel).sort(), ['Ana', null].sort())
})

test('frases para comunicação: singular, plural e só compromissos com algo cumprido', () => {
  assert.equal(fraseDoCompromisso(compromisso('meio-ambiente'), 15), 'Sua empresa já cumpriu 15 obrigações de meio ambiente.')
  assert.equal(fraseDoCompromisso(compromisso('energia'), 1, 'A Distribuidora A'), 'A Distribuidora A já cumpriu 1 obrigação para manter as pessoas com energia.')
  const ambiente = blocos.find((b) => b.area.startsWith('Meio Ambiente'))!
  const r = resultados(blocos, { [chaveIssue(ambiente)]: { responsavel: null, etapa: 'concluida' } }, temaDe)
  const texto = textoParaComunicacao(r, ['RN 1.137/2025'])
  assert.match(texto, /^Sua empresa já cumpriu 1 obrigação das normas da ANEEL \(RN 1\.137\/2025\)\./)
  assert.match(texto, /1 obrigação de meio ambiente/)
  assert.doesNotMatch(texto, /consumidor/)
  assert.match(texto, /não é certificação da ANEEL/)
})

test('CSV: aviso, cabeçalho e uma linha por obrigação cumprida, com o dispositivo', () => {
  const r = resultados(blocos, quadroComExemplo(blocos, {}, temaDe), temaDe)
  const linhas = resultadosCsv(r).trimEnd().split('\r\n')
  assert.match(linhas[0], /declarado pela equipe/)
  assert.equal(linhas[1], '"compromisso","obrigação","dispositivo","norma","área","responsável"')
  assert.equal(linhas.length - 2, totalFeitas(r))
})

test('exemplo da demonstração: cerca de metade de cada compromisso, sem perder o que já estava no quadro', () => {
  const ultimo = blocos.at(-1)!
  const q = quadroComExemplo(blocos, { [chaveIssue(ultimo)]: { responsavel: 'Ana', etapa: 'concluida' } }, temaDe)
  for (const x of resultados(blocos, q, temaDe)) {
    assert.ok(x.feitas.length >= Math.floor(x.total / 2), x.compromisso.id)
    assert.ok(x.feitas.length <= Math.ceil(x.total / 2) + 1, x.compromisso.id)
  }
  assert.equal(q[chaveIssue(ultimo)].responsavel, 'Ana')
})
