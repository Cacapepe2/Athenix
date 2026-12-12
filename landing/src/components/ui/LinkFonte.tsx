import type { ReactNode } from 'react'
import { fonteDaCitacao } from '../../content/fontes'
import { LinkHref } from './LinkHref'

/** `alvo`: link fora de frase (sozinho numa célula ou linha) ganha área de toque de 44 px. */
export function LinkFonte({ sha256, trecho, children, alvo = false }: { sha256: string; trecho: string | null | undefined; children: ReactNode; alvo?: boolean }) {
  return <LinkHref href={fonteDaCitacao(sha256, trecho)} alvo={alvo}>{children}</LinkHref>
}
