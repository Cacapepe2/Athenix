import type { ReactNode } from 'react'

/** Link para a fonte oficial; sem endereço registrado, só o texto. */
export function LinkHref({ href, children, alvo = false }: { href: string | undefined; children: ReactNode; alvo?: boolean }) {
  return href ? <a className={`underline underline-offset-4 ${alvo ? 'inline-flex min-h-11 min-w-11 items-center' : 'max-sm:inline-flex max-sm:min-h-11 max-sm:items-center'}`} href={href} target="_blank" rel="noopener noreferrer" title="Abrir fonte oficial">{children}</a> : <span>{children}</span>
}
