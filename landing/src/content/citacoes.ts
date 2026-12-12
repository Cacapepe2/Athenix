// Busca de citação sem o JSON: fontes.ts usa com todas as fontes; demo.ts (página inicial), só com o recorte
// que o vite.config.ts monta, para o fontes-publicas.json inteiro (~220 kB) não entrar no bundle da home.

export interface Localizacao { url: string; pagina: number | null; ultima_pagina: number | null; localizacao: string }
export type Citacoes = Record<string, Record<string, Localizacao>>

const chave = (texto: string) => texto.normalize('NFC').replace(/\s/g, '').replace(/^[“”"]+|[“”"]+$/g, '').replace(/…$/, '')

/** Só cria link com localização registrada. Fragmentos resumidos exigem um único destino. */
export function localizarCitacao(citacoes: Citacoes, sha256: string, trecho: string | null | undefined): string | undefined {
  if (!trecho) return undefined
  const fontes = citacoes[sha256]
  if (!fontes) return undefined
  const texto = chave(trecho)
  if (!texto) return undefined
  if (fontes[texto]) return fontes[texto].url
  const urls = new Set(Object.entries(fontes).filter(([t]) => t.startsWith(texto)).map(([, f]) => f.url))
  return urls.size === 1 ? [...urls][0] : undefined
}

type Infracoes = Record<string, { trecho: string; sha256: string }>

/** O que demo.ts lê de fontes-publicas.json, com `citacoes` reduzido às entradas que algum texto da demo pode achar
 *  (a mesma resposta de localizarCitacao para eles; conferido em citacoes.test.ts). */
export function fontesDaHome(fontes: { citacoes: Citacoes; infracoes_demo: Infracoes }, demo: { norma: { sha256: string } }) {
  const textos = new Set<string>()
  const juntar = (v: unknown): void => {
    if (typeof v === 'string') textos.add(chave(v))
    else if (v && typeof v === 'object') Object.values(v).forEach(juntar)
  }
  juntar([demo, fontes.infracoes_demo])
  textos.delete('')
  const shas = new Set([demo.norma.sha256, ...Object.values(fontes.infracoes_demo).map((i) => i.sha256)])
  const citacoes = Object.fromEntries([...shas].filter((s) => fontes.citacoes[s]).map((s) => [s, Object.fromEntries(
    Object.entries(fontes.citacoes[s]).filter(([k]) => [...textos].some((t) => k.startsWith(t))),
  )]))
  return { infracoes_demo: fontes.infracoes_demo, citacoes }
}
