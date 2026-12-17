import test from 'node:test'
import assert from 'node:assert/strict'
import { AJUDA, aprovar, conversar, iniciar, lerSessoes, marcarPasso, NENHUM, passosQueEscrevem, responder, sugestoes } from './agente.ts'
import { buscarDocumentos, consultarMedida, FERRAMENTAS, palavras } from './conectores.ts'
import { blocosDoPlano } from './filtros.ts'
import { HOJE, SIM_INICIAL } from './plano.ts'

const blocos = blocosDoPlano(SIM_INICIAL, 'preliminar', HOJE)
const manejo = blocos.find((b) => b.titulo === 'Plano de manejo vegetal atualizado' && b.situacaoPrazo === 'vencida')!
const semNada = { ...manejo, titulo: 'Xyzw qwer', frase: 'Xyzw qwer', proveCom: null, area: 'A definir', situacaoPrazo: 'depois' as const, fazer: null, evite: null }

test('busca: sem acento, sem palavras vazias, só da área (ou geral) e com duas palavras em comum', () => {
  assert.deepEqual([...palavras('Versão do Plano de Manejo')], ['plano', 'manejo'])
  assert.deepEqual(buscarDocumentos('plano de manejo vegetal', 'Meio Ambiente/Arborização').map((d) => d.titulo), ['Plano de manejo vegetal v3 (aprovado)', 'Plano de manejo vegetal v4 (rascunho)'])
  assert.deepEqual(buscarDocumentos('plano de manejo vegetal', 'TI/Sistemas'), [])
  assert.equal(consultarMedida('tempo de restabelecimento')?.valor, '7,4 h')
  assert.equal(consultarMedida('plano de manejo'), null)
})

test('pegou o card: lê antes de perguntar e pergunta o que não dá para decidir sozinho', () => {
  const s = iniciar(manejo, 'rn1137:x')
  assert.equal(s.fase, 'pergunta')
  assert.deepEqual(s.eventos.filter((e) => e.quem === 'ferramenta').map((e) => e.ferramenta), ['athenix.ler_obrigacao', 'sharepoint.buscar_documentos', 'sharepoint.ler_lista'])
  assert.ok(s.eventos.filter((e) => e.ferramenta).every((e) => !FERRAMENTAS[e.ferramenta!].escreve), 'antes de aprovar, nada escreve')
  assert.deepEqual(s.perguntas.map((p) => p.id), ['documento', 'protocolo'])
  assert.equal(s.perguntas[0].opcoes.at(-1), NENHUM)
  assert.ok(s.eventos[0].texto.includes(manejo.proveCom!), 'usa a prova pedida pelo motor, sem inventar')
})

test('respostas viram o plano; aprovar roda só o que tem ferramenta e leva o card para revisão, nunca para concluída', () => {
  let s = iniciar(manejo, 'rn1137:x')
  s = responder(manejo, s, 'Plano de manejo vegetal v3 (aprovado)')
  assert.equal(s.fase, 'pergunta')
  s = responder(manejo, s, 'Não')
  assert.equal(s.fase, 'plano')
  assert.match(s.plano[0].texto, /Abrir "Plano de manejo vegetal v3/)
  assert.ok(s.plano.some((p) => p.texto.startsWith('Levar ao Regulatório')))
  assert.equal(s.plano.filter((p) => p.origem === 'ia').length, manejo.fazer!.todas.length, 'o que vem da IA fica marcado')
  assert.equal(s.plano.at(-1)!.ferramenta, 'quadro.mover')
  assert.equal(passosQueEscrevem(s), 2)
  const { sessao, acoes } = aprovar(s)
  assert.deepEqual(acoes, [{ tipo: 'mover', destino: 'revisao' }])
  assert.equal(sessao.fase, 'executado')
  assert.ok(sessao.plano.every((p) => p.feito === !!p.ferramenta))
  assert.deepEqual(aprovar(sessao).acoes, [], 'aprovar duas vezes não repete nada')
  const i = sessao.plano.findIndex((p) => !p.ferramenta)
  assert.equal(marcarPasso(sessao, i).plano[i].feito, true)
  assert.equal(marcarPasso(sessao, 0), sessao, 'passo com ferramenta não se marca à mão')
})

test('sem documento: pergunta se existe; "ainda não existe" vira rascunho que só é criado após aprovar', () => {
  let s = iniciar(semNada, 'rn1137:y')
  assert.deepEqual(s.perguntas.map((p) => p.id), ['sem-documento'])
  s = responder(semNada, s, 'Ainda não existe')
  assert.equal(s.plano[0].ferramenta, 'sharepoint.criar_rascunho')
  assert.ok(!s.eventos.some((e) => e.ferramenta === 'sharepoint.criar_rascunho'))
  assert.ok(aprovar(s).sessao.eventos.some((e) => e.ferramenta === 'sharepoint.criar_rascunho'))
  assert.equal(responder(semNada, iniciar(semNada, 'rn1137:y'), 'Existe em outro lugar').plano[0].origem, 'pessoa')
})

test('chat: tirar, adicionar antes de mover, trocar documento, refazer; o resto recebe a ajuda', () => {
  let s = responder(manejo, responder(manejo, iniciar(manejo, 'rn1137:x'), NENHUM), 'Sim')
  const n = s.plano.length
  s = conversar(manejo, s, 'tirar passo 2')
  assert.equal(s.plano.length, n - 1)
  s = conversar(manejo, s, 'Adicionar: pedir a assinatura da diretoria')
  assert.equal(s.plano.at(-2)!.texto, 'pedir a assinatura da diretoria')
  assert.equal(s.plano.at(-1)!.ferramenta, 'quadro.mover')
  assert.equal(conversar(manejo, s, 'tirar passo 99').plano.length, s.plano.length)
  assert.equal(conversar(manejo, s, 'bom dia').eventos.at(-1)!.texto, AJUDA)
  const t = conversar(manejo, s, 'trocar documento')
  assert.equal(t.fase, 'pergunta')
  assert.equal(conversar(manejo, t, 'Plano de manejo vegetal v4 (rascunho)').fase, 'plano', 'na pergunta, o texto do chat vira resposta')
  const r = conversar(manejo, aprovar(s).sessao, 'Refazer')
  assert.equal(r.fase, 'pergunta')
  assert.ok(r.eventos.length > s.eventos.length, 'refazer mantém o histórico')
})

test('sessões guardadas: formato estranho é descartado', () => {
  const s = iniciar(manejo, 'rn1137:x')
  assert.deepEqual(lerSessoes(JSON.stringify({ 'rn1137:x': s })), { 'rn1137:x': s })
  assert.deepEqual(lerSessoes(JSON.stringify({ 'rn1137:x': { ...s, chave: 'outra' }, 'rn1137:z': { fase: 'x' } })), {})
  assert.deepEqual(lerSessoes('não é json'), {})
})

test('dúvidas sobre o plano: respondidas só com o que o motor entregou, em qualquer fase', () => {
  const s = responder(manejo, responder(manejo, iniciar(manejo, 'rn1137:x'), NENHUM), 'Não')
  const r = (t: string, x = s) => conversar(manejo, x, t).eventos.at(-1)!.texto
  assert.equal(r('Qual é o prazo?'), `Prazo: ${manejo.prazo}.`)
  assert.ok(r('O que a norma exige?').includes(manejo.trecho!.trim()), 'cita o trecho literal')
  assert.match(r('Quanto pode custar?'), /por infração.*não uma soma/)
  assert.equal(r('Como provo que cumpri?'), `Como provar: ${manejo.proveCom}`)
  assert.match(r('Por que o passo 2?'), /sugestão da IA/)
  assert.match(r('por que o passo 99?'), /Não existe o passo 99/)
  assert.equal(conversar(manejo, s, 'Qual é o prazo?').plano, s.plano, 'dúvida não muda o plano')
  const aberta = iniciar(manejo, 'rn1137:x')
  const t = conversar(manejo, aberta, 'Qual é o prazo?')
  assert.equal(t.fase, 'pergunta')
  assert.equal(t.perguntas.length, aberta.perguntas.length, 'com "?", a pergunta do card continua aberta')
  assert.deepEqual(sugestoes(s).slice(-2), ['Por que o passo 2?', 'Tirar passo 2'])
})
