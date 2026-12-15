import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { CircleHelp, Gauge, Globe, House, ListChecks, LogOut, Moon, Search, SquareKanban, Sun, Trophy, X } from 'lucide-react'
import { escolherTema, type TemaEscolhido } from '../../tema'
import { sair, useSessao, type Usuario } from '../entrar/sessao'
import { LogoMark } from '../../shared/ui/Logo'
import { armazemDoNavegador } from '../../content/respostas'
import { normaDaUrl, planos, type NormaId } from '../../content/plano'
import { NORMAS, tituloCurto, urlDetalhe } from '../../content/executivo'
import { buscarNaNorma } from '../../content/busca'

export type PaginaDemo = 'inicio' | 'executivo' | 'tarefas' | 'resultados' | 'plano'
const ITENS: { id: PaginaDemo | 'site'; href: string; rotulo: string; Icone: typeof House }[] = [
  { id: 'inicio', href: '/demo/inicio', rotulo: 'Home', Icone: House },
  { id: 'executivo', href: '/demo/executivo', rotulo: 'Visão executiva', Icone: Gauge },
  { id: 'tarefas', href: '/demo/tarefas', rotulo: 'Tarefas', Icone: SquareKanban },
  { id: 'resultados', href: '/demo/resultados', rotulo: 'Resultados', Icone: Trophy },
  { id: 'plano', href: '/demo', rotulo: 'Plano completo', Icone: ListChecks },
  { id: 'site', href: '/', rotulo: 'Site', Icone: Globe },
]

/** Layout das telas da demo: barra no topo com a marca, a navegação por ícones (o item ativo em verde suave),
 *  o tema e as dúvidas. `children` traz o próprio <header>/<main> da página. Guia visual: styles/DESIGN.md. */
export function LayoutDemo({ atual, children }: { atual: PaginaDemo; children: ReactNode }) {
  const norma = atual === 'plano' || atual === 'tarefas' ? normaDaUrl() : 'rn1137'
  const { estado, usuario } = useSessao()
  // Login ligado e sem sessão: vai para a tela de login e volta para cá depois.
  useEffect(() => { if (estado === 'fora') location.replace(`/demo/entrar?volta=${encodeURIComponent(location.pathname + location.search + location.hash)}`) }, [estado])
  return <div data-area="app" className="min-h-screen print:block">
    {(estado === 'verificando' || estado === 'fora') && <div className="verificando-acesso" role="status">Verificando acesso…</div>}
    <header className="z-30 border-b border-line bg-superficie print:hidden">
      <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-8">
        <a href="/" className="inline-flex min-h-11 shrink-0 items-center gap-2 text-xl font-bold"><LogoMark /><span className="hidden sm:inline">Athenix</span></a>
        <nav aria-label="Menu da demonstração" className="min-w-0 sm:ml-4">
          <ul className="flex items-center gap-1">
            {ITENS.map((i) => <li key={i.id}><a href={norma !== 'rn1137' && (i.id === 'executivo' || i.id === 'plano' || i.id === 'tarefas') ? i.href + '?norma=' + norma : i.href} aria-current={i.id === atual ? 'page' : undefined} title={i.rotulo} className="menu-topico gap-2 px-2"><i.Icone aria-hidden="true" className="h-5 w-5 shrink-0" /><span className="max-md:sr-only">{i.rotulo}</span></a></li>)}
          </ul>
        </nav>
        <span aria-hidden="true" className="ml-auto h-8 border-l border-line" />
        <BotaoTema />
        <Duvidas />
        {usuario && <Conta usuario={usuario} />}
      </div>
    </header>
    <div className="min-w-0">{children}</div>
  </div>
}

/** Quem entrou (nome e foto do Google/Microsoft, ou o e-mail) e o botão de sair. */
function Conta({ usuario }: { usuario: Usuario }) {
  return <span className="flex items-center gap-2">
    {usuario.foto
      ? <img src={usuario.foto} alt="" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 object-cover" style={{ borderRadius: 'var(--raio-ponto)' }} />
      : <span aria-hidden="true" className="numero-passo h-9 w-9 text-xs">{usuario.nome.slice(0, 2).toUpperCase()}</span>}
    <span className="hidden max-w-[16ch] truncate text-sm font-semibold lg:inline" title={usuario.email}>{usuario.nome}</span>
    <button type="button" className="botao-tema" aria-label={`Sair (${usuario.email})`} title="Sair" onClick={() => void sair()}><LogOut aria-hidden="true" className="h-4 w-4" /></button>
  </span>
}

/** Sol/lua: troca o tema das telas da demo e guarda a escolha no navegador (src/tema.ts). */
export function BotaoTema() {
  const [tema, setTema] = useState<TemaEscolhido>('claro')
  // O HTML pré-renderizado sai claro; depois de montar, lê o que o index.html já aplicou.
  useEffect(() => { setTema(document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro') }, [])
  const outro: TemaEscolhido = tema === 'escuro' ? 'claro' : 'escuro'
  return <button type="button" className="botao-tema" aria-label={`Usar tema ${outro}`} title={`Tema ${outro}`} aria-pressed={tema === 'escuro'}
    onClick={() => { escolherTema(outro); setTema(outro) }}>
    {tema === 'escuro' ? <Sun aria-hidden="true" className="h-5 w-5" /> : <Moon aria-hidden="true" className="h-5 w-5" />}
  </button>
}

// A barra do topo não é fixa: o menu de tópicos do plano (MenuLateral) é que acompanha a rolagem.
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
    <button type="button" className="botao px-3" aria-haspopup="dialog" aria-controls="dialogo-duvidas" onClick={() => { setRecebido(false); dialogo.current?.showModal() }}>
      <CircleHelp aria-hidden="true" className="h-5 w-5" /><span className="max-md:sr-only">Tire suas dúvidas</span>
    </button>
    {/* <dialog> nativo: prende o foco, Esc fecha e o foco volta ao botão. */}
    <dialog ref={dialogo} id="dialogo-duvidas" aria-labelledby="titulo-duvidas" className="cartao m-auto w-[min(92vw,440px)] bg-superficie p-5 text-obsidian">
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
  return <div className="flex flex-col gap-3 text-[15px]">
    <p className="rotulo">Busca no texto, sem IA</p>
    <label className="flex flex-col gap-1 font-semibold">Norma
      <select value={norma} onChange={(e) => setNorma(e.target.value as NormaId)} className="cartao min-h-11 bg-white px-3 font-normal">
        {NORMAS.map((n) => <option key={n.id} value={n.id}>{n.rotulo}</option>)}
      </select>
    </label>
    <label className="flex flex-col gap-1 font-semibold">Palavras
      <span className="relative flex items-center">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 h-4 w-4 text-ink-soft" />
        <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Ex.: plano de contingência" className="cartao min-h-11 w-full pr-3 pl-9 font-normal" />
      </span>
    </label>
    <p role="status" className="text-sm">{termo.trim() && !achados.length ? '' : achados.length ? `${achados.length} ${achados.length === 1 ? 'dever mais próximo' : 'deveres mais próximos'}` : ''}</p>
    {termo.trim() && !achados.length && <div className="vazio"><Search aria-hidden="true" className="h-6 w-6" /><span>Nenhum dever com essas palavras.</span></div>}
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
