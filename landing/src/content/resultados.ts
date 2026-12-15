// Resultados (/demo/resultados): o que a empresa JÁ cumpriu, agrupado em compromissos que fazem sentido fora
// do regulatório (meio ambiente, energia para as pessoas, consumidor, transparência). "Cumprida" = concluída
// no quadro de Tarefas (que já recebe o "Marcar como feita" do plano). A classificação é POR REGRA (tema da
// norma, palavras do texto e área), sem IA, e é sempre apresentada como automática, a conferir.
// Lógica pura, testada em resultados.test.ts.
import { celula } from './plano.ts'
import type { BlocoPlano } from './filtros.ts'
import { chaveIssue, colunaDe, estadoDe, type Quadro } from './quadro.ts'

export type CompromissoId = 'energia' | 'meio-ambiente' | 'consumidor' | 'transparencia'

export interface Compromisso {
  id: CompromissoId
  rotulo: string
  /** Completa "Sua empresa já cumpriu N …". */
  objeto: [singular: string, plural: string]
  exemplos: string
}

export const COMPROMISSOS: Compromisso[] = [
  { id: 'energia', rotulo: 'Pessoas com energia', objeto: ['obrigação para manter as pessoas com energia', 'obrigações para manter as pessoas com energia'], exemplos: 'plano de contingência, equipes em temporais, apuração de interrupções' },
  { id: 'meio-ambiente', rotulo: 'Meio ambiente', objeto: ['obrigação de meio ambiente', 'obrigações de meio ambiente'], exemplos: 'manejo da vegetação perto da rede, registro de podas' },
  { id: 'consumidor', rotulo: 'Respeito ao consumidor', objeto: ['obrigação de respeito ao consumidor', 'obrigações de respeito ao consumidor'], exemplos: 'aviso sobre falta de luz, fatura correta, atendimento' },
  { id: 'transparencia', rotulo: 'Transparência', objeto: ['obrigação de transparência com a ANEEL e o poder público', 'obrigações de transparência com a ANEEL e o poder público'], exemplos: 'relatórios à ANEEL, dados abertos, contatos oficiais' },
]
export const compromisso = (id: CompromissoId) => COMPROMISSOS.find((c) => c.id === id)!

/** Tema (seção) da RN 1.137 → compromisso. As outras normas usam capítulos como tema e caem nas regras abaixo. */
const POR_TEMA: Record<string, CompromissoId> = {
  manejo: 'meio-ambiente',
  contingencia: 'energia',
  dise: 'energia',
  cessao: 'energia',
  consumidor: 'consumidor',
  poder_publico: 'transparencia',
  informacoes: 'transparencia',
}

const AMBIENTE = /árvore|arboriza|vegeta|manejo|poda|ambient/i
const ENERGIA = /clim[aá]tic|temporal|interrup|restabelec|conting[eê]ncia|continuidade|emergencia/i
const TRANSPARENCIA = /\bANEEL\b|poder p[úu]blico|publicar|divulgar|\bsite\b|dados abertos/i

/** Compromisso da obrigação. Ordem: área de meio ambiente, tema conhecido, palavras do texto; o resto é
 *  consumidor (as normas de faturamento e mercado livre tratam da relação com quem paga a conta). */
export function compromissoDe(o: { area: string; tema?: string | null; titulo: string; frase?: string }): CompromissoId {
  if (o.area.startsWith('Meio Ambiente')) return 'meio-ambiente'
  const porTema = o.tema ? POR_TEMA[o.tema] : undefined
  if (porTema) return porTema
  const texto = `${o.titulo} ${o.frase ?? ''}`
  if (AMBIENTE.test(texto)) return 'meio-ambiente'
  if (ENERGIA.test(texto)) return 'energia'
  if (TRANSPARENCIA.test(texto)) return 'transparencia'
  return 'consumidor'
}

export interface Cumprida { bloco: BlocoPlano; compromisso: CompromissoId; responsavel: string | null }
export interface ResultadoCompromisso { compromisso: Compromisso; feitas: Cumprida[]; total: number }

/** Concluídas no quadro, por compromisso, na ordem de COMPROMISSOS. `temaDe` dá o tema da obrigação na norma. */
export function resultados(blocos: BlocoPlano[], quadro: Quadro, temaDe: (b: BlocoPlano) => string | null): ResultadoCompromisso[] {
  const r = new Map<CompromissoId, ResultadoCompromisso>(COMPROMISSOS.map((c) => [c.id, { compromisso: c, feitas: [], total: 0 }]))
  for (const b of blocos) {
    const id = compromissoDe({ area: b.area, tema: temaDe(b), titulo: b.titulo, frase: b.frase })
    const linha = r.get(id)!
    linha.total++
    const chave = chaveIssue(b)
    if (colunaDe(quadro, chave) === 'concluida') linha.feitas.push({ bloco: b, compromisso: id, responsavel: estadoDe(quadro, chave).responsavel })
  }
  return [...r.values()]
}

export const totalFeitas = (r: ResultadoCompromisso[]) => r.reduce((s, x) => s + x.feitas.length, 0)

/** "Sua empresa já cumpriu 15 obrigações de meio ambiente." (com o singular certo). */
export function fraseDoCompromisso(c: Compromisso, n: number, sujeito = 'Sua empresa'): string {
  return `${sujeito} já cumpriu ${n} ${n === 1 ? c.objeto[0] : c.objeto[1]}.`
}

export const AVISO_RESULTADOS = 'Cumprimento declarado pela equipe no Athenix (não é certificação da ANEEL). Classificação automática por tema e área: confira antes de publicar.'

/** Textos prontos para comunicação (marketing, relatório de sustentabilidade): só compromissos com algo cumprido. */
export function textoParaComunicacao(r: ResultadoCompromisso[], normas: string[], sujeito = 'Sua empresa'): string {
  const com = r.filter((x) => x.feitas.length)
  const linhas = com.map((x) => `- ${fraseDoCompromisso(x.compromisso, x.feitas.length, sujeito)} Exemplos: ${x.compromisso.exemplos}.`)
  return [
    `${sujeito} já cumpriu ${totalFeitas(r)} ${totalFeitas(r) === 1 ? 'obrigação' : 'obrigações'} das normas da ANEEL (${normas.join(', ')}).`,
    '',
    ...linhas,
    '',
    `Fonte: texto oficial das normas da ANEEL; cada obrigação tem o dispositivo citado no CSV.`,
    AVISO_RESULTADOS,
  ].join('\n') + '\n'
}

export const COLUNAS_RESULTADOS = ['compromisso', 'obrigação', 'dispositivo', 'norma', 'área', 'responsável'] as const

/** Uma linha por obrigação cumprida, para conferir e guardar como prova. */
export function resultadosCsv(r: ResultadoCompromisso[]): string {
  const corpo = r.flatMap((x) => x.feitas.map((f) => [x.compromisso.rotulo, f.bloco.frase, f.bloco.dispositivo ?? '', f.bloco.normaRotulo, f.bloco.area, f.responsavel ?? 'sem responsável'].map(celula).join(',')))
  return [celula(AVISO_RESULTADOS), COLUNAS_RESULTADOS.map(celula).join(','), ...corpo].join('\r\n') + '\r\n'
}

/** Exemplo para a demonstração (não é gravado): conclui cerca de metade de cada compromisso, de forma determinística. */
export function quadroComExemplo(blocos: BlocoPlano[], quadro: Quadro, temaDe: (b: BlocoPlano) => string | null): Quadro {
  const q: Quadro = { ...quadro }
  const vistos = new Map<CompromissoId, number>()
  for (const b of blocos) {
    const id = compromissoDe({ area: b.area, tema: temaDe(b), titulo: b.titulo, frase: b.frase })
    const i = vistos.get(id) ?? 0
    vistos.set(id, i + 1)
    if (i % 2 === 0) q[chaveIssue(b)] = { responsavel: estadoDe(quadro, chaveIssue(b)).responsavel, etapa: 'concluida' }
  }
  return q
}
