import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { buscarPorTexto, moverAtiva } from '../../content/seletor'

export interface OpcaoSeletor { valor: string; rotulo: string; dica?: string; icone?: ReactNode }

/** Seletor próprio no lugar do <select> nativo (a lista do sistema não segue tema nem fonte). Padrão "combobox só de
 *  seleção" da WAI-ARIA: o foco fica no botão e a opção ativa vai por aria-activedescendant. Com `name`, manda o valor
 *  num campo escondido, como um <select> num <form>. Estilo em index.css (.seletor-*), só nas telas do app. */
export function Seletor({ rotulo, valor, opcoes, onChange, name, emLinha = false, larguraMin = 'min-w-[12rem]' }: { rotulo: string; valor: string; opcoes: OpcaoSeletor[]; onChange: (v: string) => void; name?: string; emLinha?: boolean; larguraMin?: string }) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [ativa, setAtiva] = useState(0)
  const raiz = useRef<HTMLDivElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const busca = useRef({ texto: '', ate: 0 })
  const atual = Math.max(0, opcoes.findIndex((o) => o.valor === valor))

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node)) setAberto(false) }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])
  useEffect(() => { if (aberto) lista.current?.children[ativa]?.scrollIntoView({ block: 'nearest' }) }, [aberto, ativa])

  const abrir = (i = atual) => { setAtiva(i); setAberto(true) }
  const escolher = (i: number) => { setAberto(false); if (opcoes[i] && opcoes[i].valor !== valor) onChange(opcoes[i].valor) }
  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey && e.key === 'ArrowUp' && aberto) { e.preventDefault(); escolher(ativa); return }
    if (e.key === 'Escape' && aberto) { e.preventDefault(); e.stopPropagation(); setAberto(false); return } // não fecha o <dialog> em volta
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (aberto) escolher(ativa); else abrir(); return }
    if (e.key === 'Tab') { if (aberto) escolher(ativa); return }
    const passo = moverAtiva(aberto ? ativa : atual, e.key, opcoes.length)
    if (passo !== null) { e.preventDefault(); if (aberto) setAtiva(passo); else abrir(e.key === 'ArrowDown' || e.key === 'ArrowUp' ? atual : passo); return }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const agora = Date.now()
      busca.current = { texto: (agora < busca.current.ate ? busca.current.texto : '') + e.key, ate: agora + 600 }
      const i = buscarPorTexto(opcoes.map((o) => o.rotulo), busca.current.texto, aberto ? ativa : atual)
      if (i !== null) { if (aberto) setAtiva(i); else escolher(i) }
    }
  }

  const sel = opcoes[atual]
  return <div ref={raiz} className={`relative flex gap-1 ${emLinha ? 'items-center gap-2' : 'flex-col'}`}>
    <span id={`${id}-rotulo`} className="font-semibold">{rotulo}</span>
    <button type="button" role="combobox" id={`${id}-botao`} className={`seletor-botao ${larguraMin}`} aria-haspopup="listbox" aria-expanded={aberto} aria-controls={`${id}-lista`}
      aria-labelledby={`${id}-rotulo ${id}-botao`} aria-activedescendant={aberto ? `${id}-op-${ativa}` : undefined}
      onClick={() => (aberto ? setAberto(false) : abrir())} onKeyDown={tecla} onBlur={(e) => { if (!raiz.current?.contains(e.relatedTarget as Node | null)) setAberto(false) }}>
      {sel?.icone}<span className="min-w-0 flex-1 truncate text-left">{sel?.rotulo ?? ''}</span>
      <ChevronDown aria-hidden="true" className="seletor-seta h-4 w-4 shrink-0" />
    </button>
    {name && <input type="hidden" name={name} value={valor} />}
    <ul ref={lista} id={`${id}-lista`} role="listbox" aria-labelledby={`${id}-rotulo`} tabIndex={-1} hidden={!aberto} className={`seletor-lista ${emLinha ? 'top-full right-0' : 'top-full left-0'}`}>
      {opcoes.map((o, i) => <li key={o.valor} id={`${id}-op-${i}`} role="option" aria-selected={i === atual} data-ativa={i === ativa}
        className="seletor-opcao" onPointerDown={(e) => e.preventDefault()} onPointerEnter={() => setAtiva(i)} onClick={() => escolher(i)}>
        {o.icone}
        <span className="flex min-w-0 flex-col"><span>{o.rotulo}</span>{o.dica && <span className="text-xs font-normal text-ink-soft">{o.dica}</span>}</span>
        <Check aria-hidden="true" className="seletor-marca ml-auto h-4 w-4 shrink-0 pl-1" />
      </li>)}
    </ul>
  </div>
}
