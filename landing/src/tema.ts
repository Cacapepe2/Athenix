/** Tema das telas: `?tema=<nome>` ativa o bloco `[data-tema="<nome>"]` de styles/tokens.css (teste de
 *  identidade visual); nas telas da demo, o botão sol/lua guarda "escuro" no navegador. Guia: styles/DESIGN.md.
 *  O index.html repete a leitura num script curto, antes da primeira pintura, para a tela não piscar em branco. */
export const CHAVE_TEMA = 'athenix:tema'
export type TemaEscolhido = 'claro' | 'escuro'

interface Armazem { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function temaDaUrl(search: string): string | null {
  const nome = new URLSearchParams(search).get('tema')
  return nome && /^[a-z0-9-]{1,30}$/.test(nome) ? nome : null
}

/** A escolha do botão só vale nas telas da demo (/demo...): a landing fica sempre clara. */
export const ehTelaDaDemo = (path: string) => /^\/demo(?:\/|$)/.test(path)

function armazem(): Armazem | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function temaSalvo(a: Armazem | null = armazem()): TemaEscolhido {
  try {
    return a?.getItem(CHAVE_TEMA) === 'escuro' ? 'escuro' : 'claro'
  } catch {
    return 'claro'
  }
}

export function aplicarTema(
  doc: Document = document,
  search: string = typeof location === 'undefined' ? '' : location.search,
  path: string = typeof location === 'undefined' ? '/' : location.pathname,
  a: Armazem | null = armazem(),
) {
  const nome = temaDaUrl(search) ?? (ehTelaDaDemo(path) && temaSalvo(a) === 'escuro' ? 'escuro' : null)
  if (nome) doc.documentElement.dataset.tema = nome
  else delete doc.documentElement.dataset.tema
}

/** Botão sol/lua: grava a escolha e aplica na hora. */
export function escolherTema(tema: TemaEscolhido, doc: Document = document, a: Armazem | null = armazem()) {
  try {
    a?.setItem(CHAVE_TEMA, tema)
  } catch {
    /* sem storage: vale só nesta visita */
  }
  if (tema === 'escuro') doc.documentElement.dataset.tema = 'escuro'
  else delete doc.documentElement.dataset.tema
}
