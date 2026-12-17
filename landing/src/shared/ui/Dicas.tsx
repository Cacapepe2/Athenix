import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { posicaoDica } from '../../content/dica'

// Dica própria no lugar do `title` nativo (que não segue tema nem fonte). Qualquer elemento com `data-dica="…"` ganha
// a dica ao passar o mouse ou ao receber foco pelo teclado; Esc fecha. Uma só instância por página (no LayoutDemo).
// Posição fixa calculada na hora (content/dica.ts), para não ser cortada pelo overflow de cards; dentro de um
// <dialog> aberto, vai para dentro dele (a camada do topo do dialog cobriria a dica). Estilo em index.css (.dica).
const ATRASO = 350

export function Dicas() {
  const [alvo, setAlvo] = useState<HTMLElement | null>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const caixa = useRef<HTMLSpanElement>(null)
  const timer = useRef(0)

  useEffect(() => {
    const achar = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-dica]') : null)
    const mostrar = (el: HTMLElement | null, espera: number) => {
      clearTimeout(timer.current)
      if (!el) { setAlvo(null); return }
      timer.current = window.setTimeout(() => setAlvo(el), espera)
    }
    const sobre = (e: PointerEvent) => { if (e.pointerType === 'mouse') mostrar(achar(e), ATRASO) }
    const foco = (e: FocusEvent) => { const el = achar(e); if (el?.matches(':focus-visible')) mostrar(el, 0) }
    const fechar = () => mostrar(null, 0)
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    document.addEventListener('pointerover', sobre)
    document.addEventListener('focusin', foco)
    document.addEventListener('focusout', fechar)
    document.addEventListener('pointerdown', fechar)
    document.addEventListener('keydown', tecla)
    window.addEventListener('scroll', fechar, true)
    return () => {
      clearTimeout(timer.current)
      document.removeEventListener('pointerover', sobre)
      document.removeEventListener('focusin', foco)
      document.removeEventListener('focusout', fechar)
      document.removeEventListener('pointerdown', fechar)
      document.removeEventListener('keydown', tecla)
      window.removeEventListener('scroll', fechar, true)
    }
  }, [])

  // Liga a dica ao elemento para leitor de tela enquanto ela está visível.
  useEffect(() => {
    if (!alvo) return
    const antes = alvo.getAttribute('aria-describedby')
    alvo.setAttribute('aria-describedby', 'dica-athenix')
    return () => { if (antes) alvo.setAttribute('aria-describedby', antes); else alvo.removeAttribute('aria-describedby') }
  }, [alvo])

  useLayoutEffect(() => {
    if (!alvo || !caixa.current) { setPos(null); return }
    const r = alvo.getBoundingClientRect()
    const d = caixa.current.getBoundingClientRect()
    setPos(posicaoDica({ top: r.top, left: r.left, width: r.width, height: r.height }, { width: d.width, height: d.height }, { width: innerWidth, height: innerHeight }))
  }, [alvo])

  if (!alvo?.isConnected) return null
  return createPortal(<span ref={caixa} id="dica-athenix" role="tooltip" className="dica" style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden', top: 0, left: 0 }}>{alvo.dataset.dica}</span>,
    alvo.closest('dialog[open]') ?? document.body)
}
