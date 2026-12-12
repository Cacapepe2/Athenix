// "Seu caminho nesta norma": a rota (próximos passos em ordem), o que mudou ao recalcular, o que a empresa marcou
// como feito (só no navegador) e o conteúdo de cada passo, do GPS da norma (gps-<slug>.json, gerado fora daqui) ou,
// sem ele, do que o plano já tem. Lógica pura, testada em rota.test.ts; quem carrega o GPS (import.meta.glob) é a tela.
import { GRUPOS } from './gravidade.ts'
import { oQueFazer, proveCom, valorDaObrigacao } from './executivo.ts'
import type { Obrigacao, PlanoDados, NormaId } from './plano.ts'
import type { Armazem } from './respostas.ts'

export const REGRA_ROTA = 'Ordem: vencidas, depois o grupo mais grave da tabela de multas (REN 846), depois o prazo mais próximo; empate pela ordem na norma.'
export const TAMANHO_ROTA = 5

/** Contrato de landing/src/content/gps-<slug>.json (não mude aqui sem mudar no gerador). */
export interface GpsDever {
  passos: { n: number; acao: string; area: string }[]
  evitar: string[]
  provas: string[]
  ancora: { trecho: string; dispositivo: string; conferido: boolean }
}
export interface Gps { norma: string; gerado_em: string; modelo: string; rotulo: string; deveres: Record<string, GpsDever> }

// Grupo da REN 846 identificado no texto ou, no cenário preliminar, o sugerido pela IA (o mesmo valor da executiva).
const grupoDe = (o: Obrigacao) => valorDaObrigacao(o, null, 'preliminar')?.grupo ?? null
const peso = (g: string | null) => GRUPOS.indexOf(g as (typeof GRUPOS)[number]) // -1 sem grupo: por último

/** Passos em ordem (REGRA_ROTA), sem os marcados como feitos. `unidade` (u0046) é a posição no texto da norma. */
export function ordenarRota(obrigacoes: Obrigacao[], feitas: Iterable<string> = []): Obrigacao[] {
  const f = new Set(feitas)
  const chave = (o: Obrigacao) => [o.situacao === 'vencida' ? 0 : 1, -peso(grupoDe(o)), o.prazo.data ?? '9999', o.unidade ?? 'u9999'] as const
  return obrigacoes.filter((o) => !f.has(o.id)).map((o) => [chave(o), o] as const).sort(([a], [b]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
    return 0
  }).map(([, o]) => o)
}

/** O que entrou e o que saiu da rota entre duas versões (ids). */
export function diferencaRota(antes: string[], depois: string[]): { entraram: string[]; sairam: string[] } {
  return { entraram: depois.filter((id) => !antes.includes(id)), sairam: antes.filter((id) => !depois.includes(id)) }
}

/** "Você está aqui": feitas (marcadas no navegador), vencidas e em dia entre as que faltam. */
export function ondeEstou(obrigacoes: Obrigacao[], feitas: Iterable<string>): { emDia: number; vencidas: number; feitas: number } {
  const f = new Set(feitas)
  const resto = obrigacoes.filter((o) => !f.has(o.id))
  const vencidas = resto.filter((o) => o.situacao === 'vencida').length
  return { emDia: resto.length - vencidas, vencidas, feitas: obrigacoes.length - resto.length }
}

// Marcado como feito: só no navegador, por norma (como "o que já fazemos" em respostas.ts). Falha = lista vazia.
export const chaveFeitas = (norma: NormaId) => `athenix:feitas:v1:${norma}`
export function carregarFeitas(armazem: Armazem | null, norma: NormaId): string[] {
  try {
    const d: unknown = JSON.parse(armazem?.getItem(chaveFeitas(norma)) ?? '[]')
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
export function salvarFeitas(armazem: Armazem | null, norma: NormaId, feitas: string[]): boolean {
  try {
    if (!armazem) return false
    armazem.setItem(chaveFeitas(norma), JSON.stringify(feitas))
    return true
  } catch {
    return false
  }
}

/** Conteúdo do card de um passo: do GPS, com o rótulo dele; sem GPS para o dever, o que o plano já mostra (sugestão da IA). */
export type ConteudoPasso =
  | { origem: 'gps'; rotulo: string; passos: GpsDever['passos']; evitar: string[]; provas: string[]; ancora: GpsDever['ancora'] }
  | { origem: 'plano'; recomendamos: string[]; evitar: string[]; provar: string | null }

export function conteudoDoPasso(p: PlanoDados, o: Obrigacao, gps: Gps | null): ConteudoPasso {
  const g = gps?.deveres[o.id]
  if (gps && g) return { origem: 'gps', rotulo: gps.rotulo, passos: [...g.passos].sort((a, b) => a.n - b.n), evitar: g.evitar, provas: g.provas, ancora: g.ancora }
  return { origem: 'plano', recomendamos: oQueFazer(p, o)?.todas.slice(0, 2) ?? [], evitar: o.evite ? [o.evite.acao] : [], provar: proveCom(p, o) }
}
