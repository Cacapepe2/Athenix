// JSON bruto de cada plano-<slug>.json já carregado, por slug. Sem dado aqui dentro: no navegador quem enche é
// carregar-planos.ts (só o que a página pede, cada plano num pedaço próprio); no build, planos-ssr.ts; nos
// testes (node puro, sem Vite), a leitura do disco abaixo.
import type { Citacoes } from './citacoes.ts'

/** Normas com página na demo (rótulo e resumo em executivo.ts); a padrão abre sem ?norma=. */
export const NORMA_IDS = ['rn1137', 'ren1174'] as const
export const NORMA_PADRAO = 'rn1137'

export const brutos: Record<string, unknown> = {}
/** No navegador, as citações das fontes chegam com cada plano (vite.config.ts): fontes.ts lê daqui. */
export const citacoes: Citacoes = {}
/** Perguntas à ANEEL e trechos da comparação histórica: no navegador, um pedaço à parte, só ao abrir um dever ou no relatório. */
export const detalhes: Record<string, object> = {}
const semDetalhe = new Set<string>()
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())
export const aoRegistrar = (f: () => void) => { ouvintes.add(f) }

export function registrar(slug: string, dados: unknown) {
  const { citacoes_das_fontes, detalhe_a_carregar, ...plano } = dados as { citacoes_das_fontes?: Citacoes; detalhe_a_carregar?: boolean }
  Object.assign(citacoes, citacoes_das_fontes)
  if (detalhe_a_carregar) semDetalhe.add(slug)
  brutos[slug] = plano
  avisar()
}
export function registrarDetalhe(slug: string, dados: object) {
  detalhes[slug] = dados
  semDetalhe.delete(slug)
  avisar()
}
export const temDetalhe = (slug: string) => !semDetalhe.has(slug)

export const slugDoArquivo = (arquivo: string) => arquivo.replace(/^.*plano-|\.json(\?.*)?$/g, '')

// Node puro (npm test): import.meta.env só existe com Vite. Lê todos os plano-*.json, como o glob faria.
if (!import.meta.env) {
  const fs = process.getBuiltinModule('node:fs')
  const pasta = new URL('.', import.meta.url)
  for (const f of fs.readdirSync(pasta).sort()) if (/^plano-.*\.json$/.test(f)) brutos[slugDoArquivo(f)] = JSON.parse(fs.readFileSync(new URL(f, pasta), 'utf8'))
}
