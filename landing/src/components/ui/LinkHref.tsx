import type { ReactNode } from 'react'

/** Link para a fonte oficial; sem endereço registrado, só o texto. */
export function LinkHref({ href, children }: { href: string | undefined; children: ReactNode }) {
  return href ? <a className="underline underline-offset-4" href={href} target="_blank" rel="noopener noreferrer" title="Abrir fonte oficial">{children}</a> : <span>{children}</span>
}
