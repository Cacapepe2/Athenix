// Carrega no navegador só os planos que a página usa: cada plano-<slug>.json é um pedaço próprio (glob lazy;
// uma norma nova entra sozinha). main.tsx espera os da rota antes de renderizar; o resto vem sob demanda.
// O vite.config.ts parte cada plano em dois: o plano (com as citações das fontes) e o detalhe (?detalhe).
import { useEffect, useState } from 'react'
import { isDemo, isExecutivo, isInicio } from '../App'
import { brutos, NORMA_IDS, NORMA_PADRAO, registrar, registrarDetalhe, slugDoArquivo, temDetalhe } from './planos-dados.ts'

const arquivos = import.meta.glob('./plano-*.json', { import: 'default' })
const detalhesDosArquivos = import.meta.glob<object>('./plano-*.json', { query: '?detalhe', import: 'default' })
const SLUGS = Object.keys(arquivos).map(slugDoArquivo)
const pedidos = new Map<string, Promise<void>>()

// Promessa por pedaço: dois pedidos ao mesmo tempo baixam uma vez; falha de rede sai do cache e pode ser tentada de novo.
function pedir(chave: string, carregar: () => Promise<void>) {
  if (!pedidos.has(chave)) pedidos.set(chave, carregar().catch((e) => { pedidos.delete(chave); throw e }))
  return pedidos.get(chave)!
}

/** Slug sem arquivo (ex.: vindo de um storage antigo) é ignorado. */
export const carregarPlanos = (slugs: readonly string[]) => Promise.all(slugs.filter((s) => SLUGS.includes(s)).map((s) =>
  pedir(s, () => arquivos[`./plano-${s}.json`]().then((d) => registrar(s, d)))))

export const carregarDetalhe = (s: string) => (temDetalhe(s) || !SLUGS.includes(s) ? Promise.resolve() :
  pedir(`${s}?detalhe`, () => detalhesDosArquivos[`./plano-${s}.json`]().then((d) => registrarDetalhe(s, d))))

const normaValida = (n: string | null) => (n && (NORMA_IDS as readonly string[]).includes(n) ? n : null)
/** O mesmo critério de normaDaUrl (content/plano.ts), sem carregar o plano. */
const normaDaPagina = (search: string) => normaValida(new URLSearchParams(search).get('norma')) ?? NORMA_PADRAO

/** Planos que a rota mostra no primeiro render (o mesmo critério de normaDaUrl e dos filtros do plano). */
export function planosDaRota(path: string, search: string): string[] {
  if (isInicio(path)) return SLUGS // cartões de todas as normas publicadas, áreas e perguntas das duas
  if (!isDemo(path) && !isExecutivo(path)) return []
  const pagina = normaDaPagina(search)
  if (!isDemo(path)) return [pagina]
  // Filtro "Norma" do plano completo (?so_norma=): "todas" ou outra norma mostram deveres de fora da página.
  const so = new URLSearchParams(search).get('so_norma')
  return so === 'todas' ? [...NORMA_IDS] : [...new Set([pagina, normaValida(so) ?? pagina])]
}

/** O relatório (?relatorio=) já abre com o detalhe da norma da página. */
export const detalheDaRota = (path: string, search: string) => (isDemo(path) && new URLSearchParams(search).has('relatorio') ? [normaDaPagina(search)] : [])

/** Normas que um valor do filtro "Norma" precisa. */
export const normasDoFiltro = (norma: string) => (norma === 'todas' ? NORMA_IDS : [norma])

const CARREGANDO = 'Carregando a norma…'
const FALHOU = 'Não foi possível carregar a norma. Verifique a conexão e tente de novo.'

/** Aplica uma troca só depois de carregar as normas que ela usa; `aviso` vai num role="status". */
export function useCarregarPlanos() {
  const [aviso, setAviso] = useState('')
  const depois = (slugs: readonly string[], aplicar: () => void) => {
    if (slugs.every((s) => s in brutos)) return aplicar()
    setAviso(CARREGANDO)
    carregarPlanos(slugs).then(() => { setAviso(''); aplicar() }, () => setAviso(FALHOU))
  }
  return { aviso, depois }
}

/** Detalhe da norma da página, pedido quando `ativo`: null quando pronto, senão o texto do aviso (role="status"). */
export function useDetalhe(ativo = true): string | null {
  const slug = typeof location === 'undefined' ? NORMA_PADRAO : normaDaPagina(location.search)
  const [falhou, setFalhou] = useState(false)
  const [, setPronto] = useState(false)
  useEffect(() => { if (ativo) carregarDetalhe(slug).then(() => setPronto(true), () => setFalhou(true)) }, [ativo, slug])
  return temDetalhe(slug) ? null : falhou ? FALHOU : CARREGANDO
}
