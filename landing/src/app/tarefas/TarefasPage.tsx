import { useMemo, useRef, useState, type DragEvent } from 'react'
import { Circle, CircleCheckBig, CircleDashed, CircleDot, Eye, GripVertical, UserRound, X } from 'lucide-react'
import { LayoutDemo } from '../demo/LayoutDemo'
import { LinkFonte } from '../../shared/ui/LinkFonte'
import { NORMAS } from '../../content/executivo'
import { normaDaUrl, type NormaId } from '../../content/plano'
import { iniciais, VOCE } from '../../content/inicio'
import type { BlocoPlano } from '../../content/filtros'
import { atribuir, chaveIssue, codigoIssue, colunaDe, COLUNAS, estadoDe, mover, type Coluna } from '../../content/quadro'
import { useQuadro } from './useQuadro'
import { AgentePainel, useAgente } from './AgentePainel'
import { iniciar, type Sessao } from '../../content/agente'

// Tarefas (/demo/tarefas): quem faz cada parte do plano completo. Cada issue é um dever da distribuidora;
// arrastar troca a etapa; sem responsável, fica em Pendentes. Tudo fica no navegador (content/quadro.ts).
// Levar um card para "Em andamento" pela primeira vez chama o agente da fase 0 (AgentePainel.tsx).
const ICONE: Record<Coluna, typeof Circle> = { pendente: CircleDashed, 'a-fazer': Circle, andamento: CircleDot, revisao: Eye, concluida: CircleCheckBig }
const COR: Record<Coluna, string> = { pendente: 'text-ink-soft', 'a-fazer': 'text-ink-soft', andamento: 'text-certo', revisao: 'text-certo', concluida: 'text-certo' }
const rotuloNorma = (r: string) => r.replace('/2025', '').replace('/2026', '')

export function TarefasPage() {
  return <LayoutDemo atual="tarefas"><Quadro /></LayoutDemo>
}

function Quadro() {
  const [norma, setNorma] = useState<NormaId>(normaDaUrl)
  const [soMinhas, setSoMinhas] = useState(false)
  const [area, setArea] = useState('todas')
  const [aberta, setAberta] = useState<string | null>(null)
  const [sobre, setSobre] = useState<Coluna | null>(null)
  const [aviso, setAviso] = useState('')
  const { blocos, quadro, setQuadro, pessoas } = useQuadro()
  const { sessoes, salvar } = useAgente()
  const dialogo = useRef<HTMLDialogElement>(null)

  const daNorma = useMemo(() => blocos.filter((b) => b.norma === norma), [blocos, norma])
  const posicao = useMemo(() => new Map(NORMAS.find((n) => n.id === norma)!.dados.obrigacoes.map((o, i) => [o.id, i])), [norma])
  const areas = [...new Set(daNorma.map((b) => b.area))].sort()
  const visiveis = daNorma.filter((b) => (area === 'todas' || b.area === area) && (!soMinhas || estadoDe(quadro, chaveIssue(b)).responsavel === VOCE.nome))
  const porColuna = (c: Coluna) => visiveis.filter((b) => colunaDe(quadro, chaveIssue(b)) === c)
  const sel = aberta ? daNorma.find((b) => chaveIssue(b) === aberta) ?? null : null

  const trocarNorma = (id: NormaId) => {
    setNorma(id)
    setArea('todas')
    const q = new URLSearchParams(location.search)
    if (id === 'rn1137') q.delete('norma'); else q.set('norma', id)
    history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}`)
  }
  const moverPara = (chave: string, destino: Coluna) => {
    if (colunaDe(quadro, chave) === destino) return
    const r = mover(quadro, chave, destino, VOCE.nome)
    setQuadro(r.quadro, norma)
    const rot = COLUNAS.find((c) => c.id === destino)!.rotulo
    setAviso(`Movida para ${rot}${r.atribuiu ? ' e atribuída a você (sem responsável não sai de Pendentes)' : ''}.`)
    // Pegou o card: o agente lê a demanda na hora (só na primeira vez; depois, a sessão continua de onde parou).
    const b = destino === 'andamento' && !sessoes[chave] ? daNorma.find((x) => chaveIssue(x) === chave) : undefined
    if (b) { salvar(iniciar(b, chave)); abrir(chave) }
  }
  const soltar = (e: DragEvent<HTMLElement>, destino: Coluna) => {
    e.preventDefault()
    setSobre(null)
    const chave = e.dataTransfer.getData('text/plain')
    if (chave) moverPara(chave, destino)
  }
  const abrir = (chave: string) => { setAberta(chave); if (!dialogo.current?.open) dialogo.current?.showModal() }

  return <main id="tarefas" className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 pt-6 pb-12 sm:px-8">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="rotulo">Tarefas</p>
        <h1 className="text-[28px] leading-tight font-bold">Quem faz o quê · {rotuloNorma(NORMAS.find((n) => n.id === norma)!.rotulo)}</h1>
        <p className="text-sm text-ink-soft">Cada card é um dever do plano completo. Arraste para trocar de etapa; sem responsável, fica em Pendentes. <span className="font-semibold">Demonstração: time fictício, tudo fica neste navegador.</span></p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Norma" className="flex">
          {NORMAS.map((n) => <button key={n.id} type="button" className="seg" aria-pressed={norma === n.id} onClick={() => trocarNorma(n.id)}>{rotuloNorma(n.rotulo)}</button>)}
        </div>
        <div role="group" aria-label="De quem" className="flex">
          <button type="button" className="seg" aria-pressed={!soMinhas} onClick={() => setSoMinhas(false)}>Todas</button>
          <button type="button" className="seg" aria-pressed={soMinhas} onClick={() => setSoMinhas(true)}>Minhas</button>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">Área
          <select value={area} onChange={(e) => setArea(e.target.value)} className="min-h-11 px-3 font-normal">
            <option value="todas">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
      </div>
    </header>

    <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold num-certo">{aviso}</p>

    <div className="grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2">
      {COLUNAS.map((c) => {
        const lista = porColuna(c.id)
        const Icone = ICONE[c.id]
        return <section key={c.id} aria-labelledby={`coluna-${c.id}`} data-sobre={sobre === c.id} className="coluna flex min-h-[420px] flex-col gap-3 p-3"
          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setSobre(c.id) }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSobre(null) }}
          onDrop={(e) => soltar(e, c.id)}>
          <h2 id={`coluna-${c.id}`} className="flex items-center gap-2 px-1 text-[15px] font-semibold">
            <Icone aria-hidden="true" className={`h-4 w-4 ${COR[c.id]}`} />{c.rotulo}
            <span className={`text-sm font-normal ${c.id === 'pendente' && lista.length ? 'num-problema' : 'text-ink-soft'}`}>{lista.length}</span>
            {c.ajuda && <span className="ml-auto text-xs font-normal text-ink-soft">{c.ajuda}</span>}
          </h2>
          <ul className="flex max-h-[70vh] flex-col gap-2.5 overflow-y-auto pr-1">
            {lista.map((b) => <Card key={chaveIssue(b)} b={b} codigo={codigoIssue(b.norma, posicao.get(b.id) ?? 0)} responsavel={estadoDe(quadro, chaveIssue(b)).responsavel} abrir={() => abrir(chaveIssue(b))} />)}
          </ul>
          {!lista.length && <div className="vazio flex-1 text-sm">{c.id === 'pendente' ? 'Toda issue tem responsável.' : 'Arraste um card para cá.'}</div>}
        </section>
      })}
    </div>

    <dialog ref={dialogo} aria-labelledby="titulo-issue" className="cartao m-auto w-[min(94vw,720px)] bg-superficie p-5 text-obsidian" onClose={() => setAberta(null)}>
      {sel && <Detalhe b={sel} codigo={codigoIssue(sel.norma, posicao.get(sel.id) ?? 0)} coluna={colunaDe(quadro, chaveIssue(sel))} responsavel={estadoDe(quadro, chaveIssue(sel)).responsavel} pessoas={pessoas.map((p) => p.nome)}
        moverPara={(c) => moverPara(chaveIssue(sel), c)}
        atribuirA={(p) => { setQuadro(atribuir(quadro, chaveIssue(sel), p), norma); setAviso(p ? `Atribuída a ${p}.` : 'Sem responsável: voltou para Pendentes.') }}
        sessao={sessoes[chaveIssue(sel)]} salvar={salvar} aplicar={(a) => moverPara(chaveIssue(sel), a.destino)}
        fechar={() => dialogo.current?.close()} />}
    </dialog>
  </main>
}

function Avatar({ nome }: { nome: string | null }) {
  if (!nome) return <span title="Sem responsável" className="grid h-7 w-7 shrink-0 place-items-center border border-dashed border-borda text-ink-soft" style={{ borderRadius: 'var(--raio-ponto)' }}><UserRound aria-hidden="true" className="h-4 w-4" /></span>
  return <span title={nome} className="numero-passo h-7 w-7 text-[11px]">{nome === VOCE.nome ? <UserRound aria-hidden="true" className="h-4 w-4" /> : iniciais(nome)}</span>
}

function Card({ b, codigo, responsavel, abrir }: { b: BlocoPlano; codigo: string; responsavel: string | null; abrir: () => void }) {
  const vencida = b.situacaoPrazo === 'vencida'
  // O card inteiro abre o detalhe; o botão do título fica para teclado e leitor de tela (o clique sobe até o li).
  return <li draggable data-problema={vencida} onClick={abrir} className="bloco cartao-issue flex cursor-pointer flex-col gap-2 p-3 text-left"
    onDragStart={(e) => { e.dataTransfer.setData('text/plain', chaveIssue(b)); e.dataTransfer.effectAllowed = 'move' }}>
    <span className="flex items-start justify-between gap-2 text-xs text-ink-soft">
      <span className="flex min-w-0 items-center gap-1"><GripVertical aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="mono">{codigo}</span><span className="truncate">· {b.dispositivo ?? 'dispositivo a confirmar'}</span></span>
      <Avatar nome={responsavel} />
    </span>
    <button type="button" className="text-left text-[15px] leading-snug font-semibold" aria-haspopup="dialog">{b.titulo}</button>
    <span className="flex flex-wrap gap-1.5 text-xs">
      <span className="pilula pilula-mini">{b.area}{b.areaOrigem === 'ia' ? ' (sugerida)' : ''}</span>
      <span className={`pilula pilula-mini ${vencida ? 'pilula-problema' : ''}`}>{b.prazoCurto}</span>
    </span>
    <span className="text-xs text-ink-soft">{responsavel ? <>Responsável: <strong className="text-obsidian">{responsavel}</strong></> : <span className="num-problema font-semibold">Sem responsável</span>}</span>
  </li>
}

const STATUS: Record<Coluna, string> = { pendente: 'Pendente', 'a-fazer': 'A fazer', andamento: 'Em andamento', revisao: 'Em revisão', concluida: 'Concluída' }

function Detalhe({ b, codigo, coluna, responsavel, pessoas, moverPara, atribuirA, sessao, salvar, aplicar, fechar }: { b: BlocoPlano; codigo: string; coluna: Coluna; responsavel: string | null; pessoas: string[]; moverPara: (c: Coluna) => void; atribuirA: (p: string | null) => void; sessao: Sessao | undefined; salvar: (s: Sessao) => void; aplicar: Parameters<typeof AgentePainel>[0]['aplicar']; fechar: () => void }) {
  const IconeStatus = ICONE[coluna]
  return <div className="flex flex-col gap-4 text-[15px]">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="mono text-xs text-ink-soft">{codigo} · {b.normaRotulo}</span>
        <h2 id="titulo-issue" className="text-xl leading-snug font-bold">{b.frase}</h2>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span className={`pilula pilula-mini ${coluna === 'pendente' ? 'pilula-problema' : 'pilula-certo'}`}><IconeStatus aria-hidden="true" className="h-3.5 w-3.5" />{STATUS[coluna]}</span>
          <span className="text-ink-soft">{responsavel ? <>com <strong className="text-obsidian">{responsavel}</strong></> : 'sem responsável'}</span>
        </span>
      </div>
      <button type="button" className="botao-tema" aria-label="Fechar" onClick={fechar}><X aria-hidden="true" className="h-4 w-4" /></button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1 font-semibold">Atualizar status
        <select value={coluna} onChange={(e) => moverPara(e.target.value as Coluna)} className="min-h-11 px-3 font-normal">
          {COLUNAS.map((c) => <option key={c.id} value={c.id}>{STATUS[c.id]}{c.id === 'pendente' ? ' (tira o responsável)' : ''}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-semibold">Atualizar responsável
        <select value={responsavel ?? ''} onChange={(e) => atribuirA(e.target.value || null)} className="min-h-11 px-3 font-normal">
          <option value="">Ninguém (volta para Pendente)</option>{pessoas.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
    </div>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div><dt className="rotulo">Área (sugestão)</dt><dd>{b.area}{b.areaOrigem === 'ia' ? ' · sugerida pela IA' : ''}</dd></div>
      <div><dt className="rotulo">Prazo</dt><dd className={b.situacaoPrazo === 'vencida' ? 'num-problema font-semibold' : ''}>{b.prazoCurto}</dd></div>
    </dl>
    {b.trecho && <div className="flex flex-col gap-1"><span className="rotulo">O que a norma exige</span>
      <blockquote className="max-h-40 overflow-y-auto border-l-2 border-bronze pl-3 text-sm [overflow-wrap:anywhere]">“{b.trecho.trim()}”</blockquote>
      <span className="text-xs"><LinkFonte sha256={NORMAS.find((n) => n.id === b.norma)!.dados.norma.sha256} trecho={b.trecho}>{b.dispositivo}</LinkFonte></span>
    </div>}
    {b.fazer && <p className="text-sm"><span className="num-certo font-bold">✓</span> {b.fazer.texto} <span className="text-xs font-semibold text-ink-soft">Sugestão (IA)</span></p>}
    <a href={b.link} className="botao self-start">Ver no plano completo →</a>
    <AgentePainel b={b} chave={chaveIssue(b)} sessao={sessao} salvar={salvar} aplicar={aplicar} />
  </div>
}
