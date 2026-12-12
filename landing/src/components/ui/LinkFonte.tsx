import type { ReactNode } from 'react'
import { fonteDaCitacao } from '../../content/fontes'
import { LinkHref } from './LinkHref'

export function LinkFonte({ sha256, trecho, children }: { sha256: string; trecho: string | null | undefined; children: ReactNode }) {
  return <LinkHref href={fonteDaCitacao(sha256, trecho)}>{children}</LinkHref>
}
