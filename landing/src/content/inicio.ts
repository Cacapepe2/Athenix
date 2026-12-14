// Home da demo (/demo/inicio). Lógica pura, testada em inicio.test.ts; quem carrega os JSONs (import.meta.glob)
// é app/demo/InicioPage.tsx. Normas e áreas vêm dos dados reais; sistemas e time são fictícios ("Demonstração").
import type { PlanoDados, Situacao } from './plano.ts'

/** Contrato com o gerador: landing/src/content/normas-index.json. */
export interface IndiceNormas {
  gerado_em: string
  normas: { slug: string; nome: string; data_publicacao: string; deveres: number; resumo?: string | null; resumo_rotulo?: string | null; arquivo_plano: string; arquivo_gps: string; fonte_oficial: string | null }[]
}

/** Contrato com o gerador: landing/src/content/radar-inlabs.json. */
export interface RadarInlabs {
  gerado_em: string
  janela_dias: number
  fonte: string
  atos: { id: string; tipo: string; numero: string; data_publicacao: string; ementa: string; url: string; ja_processada: boolean }[]
}

export interface NormaCard { slug: string; nome: string; rotuloData: string; data: string; deveres: number; resumo: { texto: string; rotulo: string } | null }

/** Normas do índice; sem índice, as dos planos já gerados (`./plano-<slug>.json`), mais recente primeiro. O resumo só vem do índice. */
export function normasDaDemo(indice: IndiceNormas | undefined, planos: Record<string, Pick<PlanoDados, 'norma' | 'resumo'>>): NormaCard[] {
  if (indice) return indice.normas.map((n) => ({ slug: n.slug, nome: n.nome, rotuloData: 'publicada em', data: n.data_publicacao, deveres: n.deveres, resumo: n.resumo ? { texto: n.resumo, rotulo: n.resumo_rotulo || 'Sugestão da IA' } : null }))
  return Object.entries(planos)
    .map(([arquivo, p]) => ({ slug: arquivo.replace(/^.*plano-|\.json$/g, ''), nome: p.norma.titulo, rotuloData: p.norma.data_rotulo, data: p.norma.vigencia, deveres: p.resumo.aplicaveis, resumo: null }))
    .sort((a, b) => b.data.localeCompare(a.data))
}

export type StatusGeral = 'Ativo' | 'Algumas pendências' | 'Desativado'
/** Todos ativos: Ativo; nenhum: Desativado; senão: Algumas pendências. */
export const statusGeral = (ativos: boolean[]): StatusGeral => (ativos.every(Boolean) ? 'Ativo' : ativos.some(Boolean) ? 'Algumas pendências' : 'Desativado')
/** Selo pastel do status (tokens --cor-status-*); o texto do status vai sempre junto, nunca só a cor. */
export const classeDoStatus = (s: StatusGeral) => ({ Ativo: 'bg-status-ativo text-status-ativo-texto', 'Algumas pendências': 'bg-status-pendente text-status-pendente-texto', Desativado: 'bg-status-desativado text-status-desativado-texto' })[s]

export interface AreaPendente { area: string; vencidas: number; aVencer: number; recorrentes: number }
const CONTA: Partial<Record<Situacao, keyof Omit<AreaPendente, 'area'>>> = { vencida: 'vencidas', '90dias': 'aVencer', depois: 'aVencer', recorrente: 'recorrentes' }

/** Áreas sugeridas com obrigações vencidas, a vencer ou recorrentes (em execução); mais vencidas primeiro. */
export function areasPendentes(itens: { area: string; situacaoPrazo: Situacao }[]): AreaPendente[] {
  const m = new Map<string, AreaPendente>()
  for (const { area, situacaoPrazo } of itens) {
    const k = CONTA[situacaoPrazo]
    if (!k) continue
    const a = m.get(area) ?? { area, vencidas: 0, aVencer: 0, recorrentes: 0 }
    a[k]++
    m.set(area, a)
  }
  return [...m.values()].sort((a, b) => b.vencidas - a.vencidas || b.aVencer - a.aVencer || a.area.localeCompare(b.area))
}

export const situacaoDaArea = (area: string, areas: AreaPendente[]) => {
  const a = areas.find((x) => x.area === area)
  return !a ? 'sem pendência' : a.vencidas ? 'com pendência' : 'em iniciativa'
}

/** Atos do radar que contêm o termo (tipo, número ou ementa, sem acento nem caixa), mais recentes primeiro. */
export function filtrarRadar(atos: RadarInlabs['atos'], termo: string): RadarInlabs['atos'] {
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const q = norm(termo.trim())
  return atos.filter((a) => norm(`${a.tipo} ${a.numero} ${a.ementa}`).includes(q)).sort((a, b) => b.data_publicacao.localeCompare(a.data_publicacao))
}

/** Fictícios. Áreas com os nomes usados nos planos. */
export const SISTEMAS = [
  { id: 'sharepoint', sistema: 'SharePoint', conexao: 'Normas e evidências', desde: '2026-03-02' },
  { id: 'teams', sistema: 'Microsoft Teams', conexao: 'Alertas regulatórios', desde: '2026-03-09' },
  { id: 'outlook', sistema: 'Outlook', conexao: 'Resumo semanal', desde: '2026-04-06' },
  { id: 'powerbi', sistema: 'Power BI', conexao: 'Painel de exposição', desde: '2026-05-11' },
] as const

export const TIME = [
  { nome: 'Ana Ribeiro', cargo: 'Gerente de Regulação', area: 'Regulatório' },
  { nome: 'Bruno Costa', cargo: 'Coordenador de Operação', area: 'Operação/Manutenção' },
  { nome: 'Carla Mendes', cargo: 'Analista de Sistemas', area: 'TI/Sistemas' },
  { nome: 'Diego Alves', cargo: 'Supervisor de Atendimento', area: 'Comunicação/Atendimento' },
  { nome: 'Elisa Ramos', cargo: 'Advogada', area: 'Jurídico' },
  { nome: 'Fábio Nunes', cargo: 'Engenheiro Ambiental', area: 'Meio Ambiente/Arborização' },
]

/** Quem está acessando a demo: aparece primeiro e destacado no time. Sem login, é um perfil de exemplo. */
export const VOCE = { nome: 'Você', cargo: 'Assuntos Regulatórios', area: 'Regulatório' }

export interface Integrante { nome: string; cargo: string; area: string }
/** Áreas que podem receber alguém: as do time de exemplo, com os nomes usados nos planos. */
export const AREAS_DO_TIME = [...new Set(TIME.map((p) => p.area))]
export const LIMITE_CAMPO = 60

const chaveNome = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ')

/** Valida e acrescenta um integrante (guardado só no navegador). Devolve a lista nova ou o motivo da recusa. */
export function adicionarIntegrante(atuais: Integrante[], dados: Integrante): { lista: Integrante[]; erro?: undefined } | { lista?: undefined; erro: string } {
  const novo = { nome: dados.nome.trim().replace(/\s+/g, ' '), cargo: dados.cargo.trim().replace(/\s+/g, ' '), area: dados.area }
  if (novo.nome.length < 2) return { erro: 'Informe o nome (pelo menos 2 letras).' }
  if (novo.nome.length > LIMITE_CAMPO || novo.cargo.length > LIMITE_CAMPO) return { erro: `Use até ${LIMITE_CAMPO} caracteres.` }
  if (!AREAS_DO_TIME.includes(novo.area)) return { erro: 'Escolha uma das áreas da lista.' }
  if ([VOCE, ...TIME, ...atuais].some((p) => chaveNome(p.nome) === chaveNome(novo.nome))) return { erro: 'Essa pessoa já está no time.' }
  return { lista: [...atuais, { ...novo, cargo: novo.cargo || 'Integrante' }] }
}

export const iniciais = (nome: string) => nome.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
