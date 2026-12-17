// Agente da fase 0 (/demo/tarefas): quando alguém pega um card, ele lê a obrigação, procura nas conexões da
// empresa (simuladas, ver conectores.ts), pergunta o que não dá para decidir sozinho, propõe um plano e só
// executa o que escreve depois de "Aprovar plano". MODO ROTEIRIZADO: regras fixas, sem IA e sem custo.
// Nunca cria obrigação nem citação: só reusa o que o motor já entregou no bloco. Nunca conclui o card: o
// último passo leva para "Em revisão". Lógica pura, testada em agente.test.ts.
import type { BlocoPlano } from './filtros.ts'
import { buscarDocumentos, buscarProtocolos, consultarMedida, FERRAMENTAS, type Documento } from './conectores.ts'

export type Fase = 'pergunta' | 'plano' | 'executado'
export type Origem = 'motor' | 'ia' | 'agente' | 'pessoa'
export interface Evento { quem: 'ferramenta' | 'agente' | 'pessoa'; texto: string; ferramenta?: string }
export interface Pergunta { id: 'documento' | 'sem-documento' | 'protocolo'; texto: string; opcoes: string[] }
export interface Passo { texto: string; ferramenta: string | null; origem: Origem; feito: boolean }
export interface Sessao { chave: string; fase: Fase; eventos: Evento[]; perguntas: Pergunta[]; respostas: Record<string, string>; documentos: Documento[]; plano: Passo[] }
/** O que a tela precisa aplicar fora do agente (hoje: mover o card no quadro). */
export type AcaoExterna = { tipo: 'mover'; destino: 'revisao' }

export const NENHUM = 'Nenhum destes'
export const AJUDA = 'Ainda não sei responder isso. Pergunte sobre o prazo, o que a norma exige, quanto pode custar, como provar, o que evitar, de que área é ou por que um passo está no plano. Para ajustar, peça "tirar passo 2", "adicionar: …", "trocar documento" ou "refazer". Perguntas livres de verdade chegam com a IA (fase 1).'
const escreve = (p: Passo) => !!p.ferramenta && FERRAMENTAS[p.ferramenta].escreve
export const passosQueEscrevem = (s: Sessao) => s.plano.filter((p) => !p.feito && escreve(p)).length
const consulta = (b: BlocoPlano) => [b.titulo, b.frase, b.proveCom ?? ''].join(' ')
const usou = (ferramenta: string, texto: string): Evento => ({ quem: 'ferramenta', ferramenta, texto })

/** Pegou o card: lê tudo o que só lê e enfileira as perguntas. Sem pergunta, já monta o plano. */
export function iniciar(b: BlocoPlano, chave: string): Sessao {
  const eventos: Evento[] = [usou('athenix.ler_obrigacao', `${b.frase} (${b.dispositivo ?? 'dispositivo a confirmar'}, ${b.normaRotulo}). Prazo: ${b.prazoCurto}.${b.proveCom ? ` Prova pedida: ${b.proveCom}` : ''}`)]
  const documentos = buscarDocumentos(consulta(b), b.area)
  eventos.push(usou('sharepoint.buscar_documentos', documentos.length ? `${documentos.length} encontrado(s): ${documentos.map((d) => `"${d.titulo}"`).join(', ')}.` : `Nada parecido no site de ${b.area}.`))
  const medida = consultarMedida(consulta(b))
  if (medida) eventos.push(usou('powerbi.consultar', `${medida.medida}: ${medida.valor} (dado fictício).`))
  const perguntas: Pergunta[] = []
  if (documentos.length) perguntas.push({ id: 'documento', texto: documentos.length > 1 ? 'Achei mais de um documento. Qual é a versão que vale como evidência?' : 'Este documento é a evidência desta obrigação?', opcoes: [...documentos.map((d) => d.titulo), NENHUM] })
  else perguntas.push({ id: 'sem-documento', texto: 'Não achei evidência no SharePoint. Ela existe?', opcoes: ['Ainda não existe', 'Existe em outro lugar'] })
  if (b.situacaoPrazo === 'vencida') {
    const protocolos = buscarProtocolos(consulta(b))
    eventos.push(usou('sharepoint.ler_lista', protocolos.length ? `Lista "Protocolos ANEEL": ${protocolos.map((p) => p.numero).join(', ')}.` : 'Lista "Protocolos ANEEL": nenhum protocolo sobre este assunto.'))
    perguntas.push({ id: 'protocolo', texto: 'O prazo já passou. Já houve protocolo ou comunicação à ANEEL sobre isso?', opcoes: ['Sim', 'Não', 'Não sei'] })
  }
  return avancar(b, { chave, fase: 'pergunta', eventos, perguntas, respostas: {}, documentos, plano: [] })
}

/** Responde a primeira pergunta da fila (uma das opções ou texto livre). */
export function responder(b: BlocoPlano, s: Sessao, resposta: string): Sessao {
  const [p, ...resto] = s.perguntas
  if (s.fase !== 'pergunta' || !p || !resposta.trim()) return s
  return avancar(b, { ...s, perguntas: resto, respostas: { ...s.respostas, [p.id]: resposta.trim() }, eventos: [...s.eventos, { quem: 'agente', texto: p.texto }, { quem: 'pessoa', texto: resposta.trim() }] })
}

function avancar(b: BlocoPlano, s: Sessao): Sessao {
  // A pergunta aberta aparece no card de perguntas; entra no histórico quando é respondida.
  if (s.perguntas.length) return { ...s, fase: 'pergunta' }
  const plano = montarPlano(b, s.respostas)
  return { ...s, fase: 'plano', plano, eventos: [...s.eventos, { quem: 'agente', texto: `Plano com ${plano.length} passos. Nada que escreve roda antes de você aprovar.${b.evite ? ` Evite: ${b.evite}` : ''}` }] }
}

function montarPlano(b: BlocoPlano, r: Record<string, string>): Passo[] {
  const passo = (texto: string, ferramenta: string | null, origem: Origem): Passo => ({ texto, ferramenta, origem, feito: false })
  const prova = b.proveCom ?? b.frase
  const plano: Passo[] = []
  if (r.documento && r.documento !== NENHUM) plano.push(passo(`Abrir "${r.documento}" para você conferir se atende à prova pedida: ${prova}`, 'sharepoint.ler_documento', 'agente'))
  else if (r['sem-documento'] === 'Existe em outro lugar') plano.push(passo('Anexar ao card o link de onde a evidência está (você informa)', null, 'pessoa'))
  else plano.push(passo(`Criar rascunho da evidência na biblioteca "Evidências regulatórias": ${prova}`, 'sharepoint.criar_rascunho', 'agente'))
  for (const t of b.fazer?.todas ?? []) plano.push(passo(t, null, b.fazer!.preliminar ? 'ia' : 'motor'))
  if (r.protocolo === 'Sim') plano.push(passo('Anexar o número do protocolo à evidência', null, 'pessoa'))
  else if (r.protocolo) plano.push(passo('Levar ao Regulatório e ao Jurídico: o prazo já passou e não há protocolo registrado. A decisão sobre como regularizar é deles.', null, 'agente'))
  plano.push(passo('Registrar o andamento na lista "Acompanhamento de obrigações"', 'sharepoint.atualizar_item_lista', 'agente'))
  plano.push(passo('Mover o card para "Em revisão" (quem revisa decide se está concluído)', 'quadro.mover', 'agente'))
  return plano
}

/** "Aprovar plano": roda os passos com ferramenta (os que só dependem de pessoa ficam abertos) e devolve o que
 *  a tela precisa aplicar. Só vale na fase de plano. */
export function aprovar(s: Sessao): { sessao: Sessao; acoes: AcaoExterna[] } {
  if (s.fase !== 'plano' || !s.plano.length) return { sessao: s, acoes: [] }
  const eventos: Evento[] = [...s.eventos, { quem: 'pessoa', texto: 'Aprovei o plano.' }]
  const acoes: AcaoExterna[] = []
  const plano = s.plano.map((p) => {
    if (!p.ferramenta || p.feito) return p
    if (p.ferramenta === 'quadro.mover') acoes.push({ tipo: 'mover', destino: 'revisao' })
    eventos.push(usou(p.ferramenta, RESULTADO[p.ferramenta]?.(s) ?? 'Feito.'))
    return { ...p, feito: true }
  })
  const abertos = plano.filter((p) => !p.feito).length
  eventos.push({ quem: 'agente', texto: abertos ? `Pronto. ${abertos} passo(s) dependem de pessoa e continuam abertos no plano.` : 'Pronto. Agora é a revisão humana.' })
  return { sessao: { ...s, fase: 'executado', plano, eventos }, acoes }
}

/** Depois de aprovar, a pessoa marca (ou desmarca) os passos que dependem dela. Passo com ferramenta não muda. */
export function marcarPasso(s: Sessao, i: number): Sessao {
  const p = s.plano[i]
  if (s.fase !== 'executado' || !p || p.ferramenta) return s
  return { ...s, plano: s.plano.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) }
}

const RESULTADO: Record<string, (s: Sessao) => string> = {
  'sharepoint.ler_documento': (s) => `Aberto "${s.respostas.documento}" (simulado). A conferência do conteúdo é sua.`,
  'sharepoint.criar_rascunho': (s) => `Rascunho criado em Evidências regulatórias/${s.chave.replace(':', '-')}-rascunho.docx (simulado).`,
  'sharepoint.atualizar_item_lista': () => 'Lista "Acompanhamento de obrigações" atualizada: em revisão (simulado).',
  'quadro.mover': () => 'Card movido para "Em revisão".',
}

const PORQUE: Record<Origem, string> = {
  motor: 'vem do plano do motor para esta obrigação.',
  ia: 'é uma sugestão da IA guardada no plano (preliminar): confira antes de seguir.',
  agente: 'é regra fixa do agente: evidência, registro e revisão humana entram em toda obrigação.',
  pessoa: 'foi você que pediu ou depende de você.',
}

/** Dúvida sobre a obrigação ou o plano, respondida só com o que o motor já entregou (sem inventar). null: não é dúvida conhecida. */
export function duvida(b: BlocoPlano, s: Sessao, n: string): string | null {
  const passo = n.match(/passo\s+(\d+)/)
  if (passo && /por\s*que|porque|pra que|para que/.test(n)) {
    const p = s.plano[Number(passo[1]) - 1]
    return p ? `O passo ${passo[1]} ${PORQUE[p.origem]}` : `Não existe o passo ${passo[1]}${s.plano.length ? `; o plano tem ${s.plano.length}` : ' ainda'}.`
  }
  if (/prazo|quando|vence|venceu|data/.test(n)) return `Prazo: ${b.prazo}.`
  if (/multa|valor|custa|custar|risco|quanto|penalidade/.test(n)) return b.valor ? `${b.textoValor} por infração (${b.gravidadeRotulo}). É o teto de uma infração, não uma soma.` : 'O valor desta obrigação ainda não foi enquadrado.'
  if (/prov(a|ar|o)\b|evidencia|comprov/.test(n)) return b.proveCom ? `Como provar: ${b.proveCom}` : 'O plano não indica a prova para esta obrigação.'
  if (/evit|cuidado|erro/.test(n)) return b.evite ? `Evite: ${b.evite}` : 'O plano não traz um "evite" para esta obrigação.'
  if (/area|quem|responsavel|setor/.test(n)) return `Área: ${b.area}${b.areaOrigem === 'ia' ? ' (sugerida pela IA, confira)' : ''}.`
  if (/exige|norma|diz|trecho|artigo|item|dispositivo|obrigacao/.test(n)) return b.trecho ? `${b.dispositivo ?? 'Dispositivo a confirmar'}, texto literal: "${b.trecho.trim()}"` : 'O trecho literal desta obrigação não está no plano.'
  if (/fazer|como|acao|acoes|o que/.test(n)) return b.fazer?.todas.length ? `O que fazer${b.fazer.preliminar ? ' (sugestão da IA)' : ''}: ${b.fazer.todas.join(' ')}` : 'O plano não traz ações para esta obrigação além da evidência.'
  return null
}

/** Sugestões de mensagem para os botões abaixo do chat, conforme a fase. */
export function sugestoes(s: Sessao): string[] {
  const base = ['Qual é o prazo?', 'O que a norma exige?', 'Quanto pode custar?', 'Como provo que cumpri?']
  if (s.fase === 'plano') return [...base, 'Por que o passo 2?', 'Tirar passo 2']
  if (s.fase === 'executado') return [...base, 'Refazer']
  return base
}

/** Chat: dúvidas sobre o plano, comandos de ajuste e, na fase de pergunta, a resposta em texto livre. */
export function conversar(b: BlocoPlano, s: Sessao, texto: string): Sessao {
  const t = texto.trim()
  if (!t) return s
  const n = t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const fala = (resposta: string, mudou: Partial<Sessao> = {}): Sessao => ({ ...s, ...mudou, eventos: [...s.eventos, { quem: 'pessoa', texto: t }, { quem: 'agente', texto: resposta }] })
  if (/^(refazer|recomecar)\b/.test(n)) {
    const nova = iniciar(b, s.chave)
    return { ...nova, eventos: [...s.eventos, { quem: 'pessoa', texto: t }, ...nova.eventos] }
  }
  // Pergunta com "?" é dúvida mesmo com um card de pergunta aberto (que continua esperando resposta).
  if (s.fase === 'pergunta') return t.endsWith('?') && duvida(b, s, n) ? fala(duvida(b, s, n)!) : responder(b, s, t)
  if (s.fase === 'executado') return fala(duvida(b, s, n) ?? `O plano já rodou. Pergunte sobre ele ou escreva "refazer" para começar de novo.`)
  const tirar = n.match(/^(tirar|tira|remover|remove|apagar|excluir)\s+(o\s+)?passo\s+(\d+)/)
  if (tirar) {
    const i = Number(tirar[3]) - 1
    if (!s.plano[i]) return fala(`Não existe o passo ${tirar[3]}. O plano tem ${s.plano.length}.`)
    return fala(`Tirei o passo ${i + 1}.`, { plano: s.plano.filter((_, j) => j !== i) })
  }
  const novo = t.match(/^(adicionar|adiciona|incluir|inclui|acrescentar)\s*:?\s*(.+)$/i)
  if (novo) return fala('Acrescentei no fim do plano, antes de mover o card.', { plano: [...s.plano.slice(0, -1), { texto: novo[2].trim(), ferramenta: null, origem: 'pessoa', feito: false }, ...s.plano.slice(-1)] })
  if (/trocar\s+(o\s+)?documento|outro documento/.test(n)) {
    if (!s.documentos.length) return fala('Não achei documentos para escolher. Escreva "refazer" se algo mudou no SharePoint.')
    const p: Pergunta = { id: 'documento', texto: 'Qual documento vale como evidência?', opcoes: [...s.documentos.map((d) => d.titulo), NENHUM] }
    return fala('Certo, vamos escolher de novo.', { fase: 'pergunta', perguntas: [p], plano: [] })
  }
  return fala(duvida(b, s, n) ?? AJUDA)
}

const FASES: readonly string[] = ['pergunta', 'plano', 'executado'] satisfies Fase[]
/** Lê as sessões guardadas no navegador; o que tiver formato estranho é descartado. */
export function lerSessoes(texto: string | null): Record<string, Sessao> {
  try {
    const d: unknown = JSON.parse(texto ?? '{}')
    if (!d || typeof d !== 'object' || Array.isArray(d)) return {}
    const r: Record<string, Sessao> = {}
    for (const [k, v] of Object.entries(d as Record<string, Partial<Sessao>>)) {
      if (v && v.chave === k && FASES.includes(v.fase as string) && [v.eventos, v.perguntas, v.documentos, v.plano].every(Array.isArray) && v.respostas && typeof v.respostas === 'object') r[k] = v as Sessao
    }
    return r
  } catch {
    return {}
  }
}
