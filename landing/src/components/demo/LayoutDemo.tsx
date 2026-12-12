import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { CircleHelp, Menu, X } from 'lucide-react'
import { LogoMark } from '../ui/Logo'
import { armazemDoNavegador } from '../../content/respostas'
import { normaDaUrl, planos, type NormaId } from '../../content/plano'
import { NORMAS, tituloCurto, urlDetalhe } from '../../content/executivo'
import { useCarregarPlanos } from '../../content/carregar-planos'
import { buscarNaNorma } from '../../content/busca'

export type PaginaDemo = 'inicio' | 'executivo' | 'plano'
const ITENS: { id: PaginaDemo; href: string; rotulo: string }[] = [
  { id: 'inicio', href: '/demo/inicio', rotulo: 'Home' },
  { id: 'executivo', href: '/demo/executivo', rotulo: 'Visão executiva' },
  { id: 'plano', href: '/demo', rotulo: 'Plano completo' },
]

/** Layout das páginas da demo: sidebar fixa (menu recolhível no celular) e o conteúdo ao lado.
 *  `children` traz o próprio <header>/<main> da página. A marca Athenix mora só aqui (no celular, na barra recolhida). */
export function LayoutDemo({ atual, children }: { atual: PaginaDemo; children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return <div className="min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)] print:block">
    <div className="z-30 border-b-[length:var(--borda-forte)] border-obsidian bg-white lg:sticky lg:top-0 lg:h-screen lg:border-r-[length:var(--borda-forte)] lg:border-b-0 print:hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-2 lg:hidden">
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-bold"><LogoMark />Athenix</a>
        <button type="button" className="botao" aria-expanded={aberto} aria-controls="menu-demo" onClick={() => setAberto(!aberto)}>
          {aberto ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}{aberto ? 'Fechar menu' : 'Menu'}
        </button>
      </div>
      <div id="menu-demo" className={`${aberto ? 'flex' : 'hidden'} flex-col justify-between gap-6 px-4 pb-4 lg:flex lg:h-full lg:py-6`}>
        <nav aria-label="Menu da demonstração">
          <a href="/" className="mb-6 hidden min-h-11 items-center gap-2 text-xl font-bold lg:inline-flex"><LogoMark />Athenix</a>
          <ul className="flex flex-col gap-1">
            {ITENS.map((i) => <li key={i.id}><a href={i.href} aria-current={i.id === atual ? 'page' : undefined} className="menu-topico px-2">{i.rotulo}</a></li>)}
          </ul>
        </nav>
        <Duvidas />
      </div>
    </div>
    <div className="min-w-0">{children}</div>
  </div>
}

// No celular a barra não é fixa: o menu de tópicos do plano (MenuLateral) é que acompanha a rolagem.
function Duvidas() {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [recebido, setRecebido] = useState(false)
  const [aba, setAba] = useState<'enviar' | 'buscar'>('enviar')
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const a = armazemDoNavegador()
    try {
      const lista = JSON.parse(a?.getItem('athenix:demo:duvidas') ?? '[]') as unknown[]
      a?.setItem('athenix:demo:duvidas', JSON.stringify([...lista, { email: f.get('email'), duvida: f.get('duvida'), em: new Date().toISOString() }]))
    } catch { /* sem storage: só a mensagem */ }
    setRecebido(true)
    e.currentTarget.reset()
  }
  // Padrão de abas do ARIA: setas trocam a aba e levam o foco a ela.
  const trocarAba = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const outra = aba === 'enviar' ? 'buscar' : 'enviar'
    setAba(outra)
    document.getElementById(`aba-${outra}`)?.focus()
  }
  return <>
    <button type="button" className="botao w-full justify-start" aria-haspopup="dialog" aria-controls="dialogo-duvidas" onClick={() => { setRecebido(false); dialogo.current?.showModal() }}>
      <CircleHelp aria-hidden="true" className="h-6 w-6" /><span className="cartao px-2 py-0.5 text-sm">Tire suas dúvidas</span>
    </button>
    {/* <dialog> nativo: prende o foco, Esc fecha e o foco volta ao botão. */}
    <dialog ref={dialogo} id="dialogo-duvidas" aria-labelledby="titulo-duvidas" className="cartao m-auto w-[min(92vw,440px)] bg-white p-5 text-obsidian backdrop:bg-obsidian/50">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id="titulo-duvidas" className="text-xl font-bold">Tire suas dúvidas</h2>
        <button type="button" className="botao px-3" aria-label="Fechar" onClick={() => dialogo.current?.close()}><X aria-hidden="true" className="h-4 w-4" /></button>
      </div>
      <div role="tablist" aria-label="Como tirar a dúvida" className="mb-4 grid grid-cols-2 gap-2" onKeyDown={trocarAba}>
        {ABAS.map((a) => <button key={a.id} type="button" role="tab" id={`aba-${a.id}`} aria-controls={`painel-${a.id}`} aria-selected={aba === a.id} tabIndex={aba === a.id ? 0 : -1}
          className={`botao px-2 ${aba === a.id ? 'botao-escuro' : ''}`} onClick={() => setAba(a.id)}>{a.rotulo}</button>)}
      </div>
      <div role="tabpanel" id="painel-enviar" aria-labelledby="aba-enviar" hidden={aba !== 'enviar'}>
        <form onSubmit={enviar} className="flex flex-col gap-3 text-[15px]">
          <label className="flex flex-col gap-1 font-semibold">E-mail<input name="email" type="email" required autoComplete="email" className="cartao min-h-11 px-3 font-normal" /></label>
          <label className="flex flex-col gap-1 font-semibold">Dúvida<textarea name="duvida" required rows={4} className="cartao px-3 py-2 font-normal" /></label>
          <button type="submit" className="botao botao-escuro">Enviar dúvida</button>
          <p role="status" className="text-sm">{recebido ? 'Recebido. Demonstração: nada foi enviado.' : ''}</p>
        </form>
      </div>
      <div role="tabpanel" id="painel-buscar" aria-labelledby="aba-buscar" hidden={aba !== 'buscar'}><BuscarNaNorma /></div>
    </dialog>
  </>
}

const ABAS = [{ id: 'enviar', rotulo: 'Enviar dúvida' }, { id: 'buscar', rotulo: 'Buscar na norma' }] as const

/** Busca por palavras nos deveres do plano (content/busca.ts): mostra a citação literal e leva ao dever. */
function BuscarNaNorma() {
  const [norma, setNorma] = useState<NormaId>(normaDaUrl)
  const [termo, setTermo] = useState('')
  const achados = useMemo(() => buscarNaNorma(planos[norma].obrigacoes, termo), [norma, termo])
  const { aviso, depois } = useCarregarPlanos()
  return <div className="flex flex-col gap-3 text-[15px]">
    <p className="text-sm font-semibold text-bronze-deep">Busca no texto, sem IA</p>
    <label className="flex flex-col gap-1 font-semibold">Norma
      <select value={norma} onChange={(e) => { const n = e.target.value as NormaId; depois([n], () => setNorma(n)) }} className="cartao min-h-11 bg-white px-3 font-normal">
        {NORMAS.map((n) => <option key={n.id} value={n.id}>{n.rotulo}</option>)}
      </select>
    </label>
    <label className="flex flex-col gap-1 font-semibold">Palavras<input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} className="cartao min-h-11 px-3 font-normal" /></label>
    <p role="status" className={aviso ? 'text-sm font-semibold' : 'sr-only'}>{aviso}</p>
    <p role="status" className="text-sm">{termo.trim() && !achados.length ? 'Nenhum dever com essas palavras.' : achados.length ? `${achados.length} ${achados.length === 1 ? 'dever mais próximo' : 'deveres mais próximos'}` : ''}</p>
    {!!achados.length && <ol className="flex flex-col gap-3">
      {achados.map((o) => <li key={o.id} className="border-t border-line pt-3">
        <h3 className="font-bold">{tituloCurto(o)}</h3>
        <p className="text-sm">{o.dispositivo ?? 'dispositivo a confirmar'}</p>
        <blockquote className="mt-1 max-h-40 overflow-y-auto border-l-2 border-bronze p-2 text-sm [overflow-wrap:anywhere]">“{o.trecho}”</blockquote>
        <a href={urlDetalhe(norma, o.id)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver o dever<span className="sr-only"> ({o.dispositivo})</span></a>
      </li>)}
    </ol>}
  </div>
}
