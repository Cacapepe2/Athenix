// Tarefas (/demo/tarefas): cada issue é um dever da distribuidora no plano completo (o mesmo bloco de
// "Obrigações"). O time atribui responsável e arrasta entre etapas. Sem responsável, a issue fica em
// "Pendentes". Tudo fica no navegador. Lógica pura, testada em quadro.test.ts.
import type { BlocoPlano } from './filtros.ts'
import type { NormaId } from './plano.ts'

export type Etapa = 'a-fazer' | 'andamento' | 'revisao' | 'concluida'
export type Coluna = 'pendente' | Etapa
export interface EstadoIssue { responsavel: string | null; etapa: Etapa }
/** Chave `norma:id` → estado. Issue sem entrada: sem responsável, "A fazer" (logo, em Pendentes). */
export type Quadro = Record<string, EstadoIssue>

export const COLUNAS: { id: Coluna; rotulo: string; ajuda: string }[] = [
  { id: 'pendente', rotulo: 'Pendentes', ajuda: 'sem responsável' },
  { id: 'a-fazer', rotulo: 'A fazer', ajuda: 'com responsável' },
  { id: 'andamento', rotulo: 'Em andamento', ajuda: '' },
  { id: 'revisao', rotulo: 'Em revisão', ajuda: '' },
  { id: 'concluida', rotulo: 'Concluídas', ajuda: '' },
]
const ETAPAS: readonly string[] = ['a-fazer', 'andamento', 'revisao', 'concluida'] satisfies Etapa[]
export const CHAVE_QUADRO = 'athenix:demo:quadro:v1'
export const chaveIssue = (b: Pick<BlocoPlano, 'norma' | 'id'>) => `${b.norma}:${b.id}`
const SEM: EstadoIssue = { responsavel: null, etapa: 'a-fazer' }
export const estadoDe = (q: Quadro, chave: string): EstadoIssue => q[chave] ?? SEM

/** Concluída vale com ou sem responsável; fora isso, sem responsável é sempre Pendente. */
export function colunaDe(q: Quadro, chave: string): Coluna {
  const e = estadoDe(q, chave)
  return e.etapa === 'concluida' ? 'concluida' : e.responsavel ? e.etapa : 'pendente'
}

/** Arrastar para uma coluna. Para Pendentes, tira o responsável. Para outra etapa sem responsável,
 *  atribui a quem moveu (`quem`) e avisa (`atribuiu`). */
export function mover(q: Quadro, chave: string, destino: Coluna, quem: string): { quadro: Quadro; atribuiu: boolean } {
  const e = estadoDe(q, chave)
  if (destino === 'pendente') return { quadro: { ...q, [chave]: { responsavel: null, etapa: 'a-fazer' } }, atribuiu: false }
  const atribuiu = !e.responsavel && destino !== 'concluida'
  return { quadro: { ...q, [chave]: { responsavel: atribuiu ? quem : e.responsavel, etapa: destino } }, atribuiu }
}

/** Trocar o responsável. Sem ninguém, a issue volta para Pendentes (a menos que já esteja concluída). */
export function atribuir(q: Quadro, chave: string, pessoa: string | null): Quadro {
  const e = estadoDe(q, chave)
  return { ...q, [chave]: { responsavel: pessoa, etapa: e.etapa } }
}

/** Issues abertas (não concluídas) de cada pessoa: o número que aparece no time da Home. */
export function abertasPorPessoa(q: Quadro): Map<string, number> {
  const m = new Map<string, number>()
  for (const e of Object.values(q)) if (e.responsavel && e.etapa !== 'concluida') m.set(e.responsavel, (m.get(e.responsavel) ?? 0) + 1)
  return m
}

/** Exemplo inicial (você e as pessoas fictícias): cada pessoa pega as 3 primeiras issues da sua área na ordem da
 *  executiva (vencidas e maior valor primeiro), uma em cada etapa; o resto fica em Pendentes. Determinístico. */
export function quadroDeExemplo(blocos: BlocoPlano[], pessoas: { nome: string; area: string }[]): Quadro {
  const q: Quadro = {}
  const etapas: Etapa[] = ['andamento', 'a-fazer', 'revisao']
  for (const p of pessoas) {
    blocos.filter((b) => b.area === p.area && !q[chaveIssue(b)]).slice(0, etapas.length)
      .forEach((b, i) => { q[chaveIssue(b)] = { responsavel: p.nome, etapa: etapas[i] } })
  }
  return q
}

/** Lê o quadro guardado; formato estranho vira null (a página usa o exemplo). */
export function lerQuadro(texto: string | null): Quadro | null {
  try {
    const d: unknown = JSON.parse(texto ?? 'null')
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null
    const q: Quadro = {}
    for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
      const e = v as Partial<EstadoIssue>
      if (!/^[a-z0-9]+:.+$/.test(k) || !e || !ETAPAS.includes(e.etapa as Etapa)) continue
      q[k] = { responsavel: typeof e.responsavel === 'string' && e.responsavel ? e.responsavel : null, etapa: e.etapa as Etapa }
    }
    return q
  } catch {
    return null
  }
}

/** Liga com "Marcar como feita" do plano: concluídas viram feitas, e o que foi marcado lá aparece concluído aqui. */
export function feitasDaNorma(q: Quadro, norma: NormaId): string[] {
  return Object.entries(q).filter(([k, e]) => k.startsWith(`${norma}:`) && e.etapa === 'concluida').map(([k]) => k.slice(norma.length + 1))
}
export function comFeitas(q: Quadro, norma: NormaId, feitas: string[]): Quadro {
  const r = { ...q }
  for (const id of feitas) {
    const k = `${norma}:${id}`
    r[k] = { responsavel: estadoDe(q, k).responsavel, etapa: 'concluida' }
  }
  return r
}

/** Código curto da issue: sigla da norma + posição no plano (ex.: RN1137-012). */
export const codigoIssue = (norma: NormaId, posicao: number) => `${norma.toUpperCase()}-${String(posicao + 1).padStart(3, '0')}`
