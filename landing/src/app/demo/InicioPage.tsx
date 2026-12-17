import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { CalendarDays, Download, Inbox, Search, UserPlus, UserRound, X, Check } from 'lucide-react'
import { LayoutDemo } from './LayoutDemo'
import { FAQS, urlPerguntas } from '../plano/FaqNorma'
import { useHoje } from '../../shared/hooks/useHoje'
import { dataBR, HOJE, SIM_INICIAL, type NormaId, type PlanoDados } from '../../content/plano'
import { urlPlanoCompleto } from '../../content/executivo'
import { blocosDoPlano } from '../../content/filtros'
import { tarefasCsv } from '../../content/tarefas'
import { armazemDoNavegador } from '../../content/respostas'
import { UploadNorma } from './UploadNorma'
import { useQuadro } from '../tarefas/useQuadro'
import { abertasPorPessoa } from '../../content/quadro'
import { Seletor } from '../../shared/ui/Seletor'
import { adicionarIntegrante, AREAS_DO_TIME, areasPendentes, classeDoStatus, filtrarRadar, iniciais, LIMITE_CAMPO, normasDaDemo, situacaoDaArea, SISTEMAS, statusGeral, TIME, VOCE, type AreaPendente, type IndiceNormas, type Integrante, type RadarInlabs, type StatusGeral } from '../../content/inicio'

// Os arquivos do gerador podem ainda não existir: o glob devolve {} e a página segue com o que há.
const indice = Object.values(import.meta.glob<IndiceNormas>('../../content/normas-index.json', { eager: true, import: 'default' }))[0]
const radar = Object.values(import.meta.glob<RadarInlabs>('../../content/radar-inlabs.json', { eager: true, import: 'default' }))[0]
const NORMAS_DEMO = normasDaDemo(indice, import.meta.glob<PlanoDados>('../../content/plano-*.json', { eager: true, import: 'default' }))

/** Estado guardado só no navegador (lido depois da montagem, para não quebrar a hidratação). */
function useLocal<T>(chave: string, inicial: T): [T, (v: T) => void] {
  const [v, setV] = useState(inicial)
  useEffect(() => {
    try { const b = armazemDoNavegador()?.getItem(chave); if (b) setV(JSON.parse(b) as T) } catch { /* fica o inicial */ }
  }, [chave])
  return [v, (n: T) => { setV(n); try { armazemDoNavegador()?.setItem(chave, JSON.stringify(n)) } catch { /* só em memória */ } }]
}

function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  Object.assign(document.createElement('a'), { href: url, download: nome }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const DADOS_REAIS = 'Dados reais do plano gerado a partir da norma oficial.'

const Demonstracao = () => <span className="cartao px-2 py-0.5 text-sm font-semibold text-bronze-deep">Demonstração · dados fictícios</span>
const Status = ({ s }: { s: StatusGeral }) => <strong className={`rounded-card px-2 py-0.5 ${classeDoStatus(s)}`}>{s}</strong>

function Secao({ id, titulo, demo, acao, faixa, children }: { id: string; titulo: string; demo?: boolean; acao?: ReactNode; faixa?: boolean; children: ReactNode }) {
  return <section id={id} aria-labelledby={`titulo-${id}`} className={`flex flex-col gap-4 ${faixa ? 'faixa' : ''}`}>
    <div className="flex flex-wrap items-center gap-3 border-b-[length:var(--borda-titulo)] border-obsidian pb-2">
      <h2 id={`titulo-${id}`} className={demo ? 'text-xl font-bold' : 'text-[28px] leading-tight font-bold'}>{titulo}</h2>
      {demo && <Demonstracao />}
      {acao && <span className="ml-auto">{acao}</span>}
    </div>
    {children}
  </section>
}

export function InicioPage() {
  const hoje = useHoje()
  const [ligados, setLigados] = useLocal<Record<string, boolean>>('athenix:demo:sistemas', {})
  const ativo = (id: string) => ligados[id] !== false
  const status = statusGeral(SISTEMAS.map((s) => ativo(s.id)))
  const [fora, setFora] = useLocal<string[]>('athenix:demo:desacompanhadas', [])
  const blocos = useMemo(() => blocosDoPlano(SIM_INICIAL, 'preliminar', HOJE), [])
  const areas = useMemo(() => areasPendentes(blocos.filter((b) => !fora.includes(b.norma))), [blocos, fora])

  return <LayoutDemo atual="inicio">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 text-sm sm:px-8">
      <span className="pilula mono"><CalendarDays aria-hidden="true" className="h-4 w-4 text-certo" />{hoje ? dataBR(hoje) : 'hoje'}</span>
      <span>Status dos sistemas: <Status s={status} /> <span className="text-ink-soft">(demonstração · dados fictícios)</span></span>
    </header>
    <main id="conteudo" className="mx-auto flex max-w-[1100px] flex-col gap-10 px-4 pt-6 pb-12 sm:px-8">
      <h1 className="sr-only">Home da demonstração Athenix</h1>
      <section aria-label="Boas-vindas" className="painel-tom grid gap-4 p-5 sm:grid-cols-[1.2fr_1fr] sm:p-6">
        <div className="flex flex-col gap-2">
          <p className="text-lg font-bold">Bem-vindo. Aqui você confere:</p>
          <ul className="flex flex-col gap-1.5 text-[15px]">
            <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-certo" /><span>a <strong>conexão dos sistemas</strong> e as <strong>normas acompanhadas e recomendadas</strong>;</span></li>
            <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-certo" /><span><strong>quem responde por cada área</strong> do seu time;</span></li>
            <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-certo" /><span>quais tarefas estão <strong>em execução ou atrasadas</strong>.</span></li>
          </ul>
        </div>
        <div className="flex flex-col gap-2 text-[15px]">
          <p className="rotulo">No menu</p>
          <a href="/demo/executivo" className="font-semibold underline underline-offset-4">Visão executiva</a>
          <span><a href="/demo/tarefas" className="font-semibold underline underline-offset-4">Tarefas do time</a> <span className="text-sm text-ink-soft">(o que foi cumprido aparece nos Resultados da Visão executiva)</span></span>
          <a href="/demo" className="font-semibold underline underline-offset-4">Plano completo</a>
        </div>
      </section>

      <Time areas={areas} />

      <Secao id="normas" titulo="Normas que a Athenix acompanha para você" faixa>
        <p className="text-sm">{DADOS_REAIS}</p>
        <Acoes />
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
          {NORMAS_DEMO.map((n) => {
            const seguindo = !fora.includes(n.slug)
            const faq = FAQS[n.slug as NormaId]
            return <li key={n.slug} className="cartao flex flex-col gap-2 p-4">
              <a href={urlPlanoCompleto(n.slug as NormaId)} className="inline-flex min-h-11 items-center text-lg leading-tight font-bold underline underline-offset-4">{n.nome}</a>
              <span className="text-sm text-ink-soft">{n.rotuloData} {dataBR(n.data)} · <strong className="text-obsidian">{n.deveres}</strong> deveres</span>
              {!seguindo && <span className="text-sm font-semibold">Fora do acompanhamento</span>}
              {n.resumo && <p className="painel-tom p-3 text-sm" data-dica={n.resumo.texto}><span className="line-clamp-4"><span className="font-semibold text-bronze-deep">{n.resumo.rotulo}:</span> {n.resumo.texto}</span></p>}
              {faq && <div className="text-sm">
                <h3 className="rotulo mt-1">Perguntas frequentes</h3>
                <ul className="mt-1 list-disc pl-5">{faq.perguntas.slice(0, 3).map((p) => <li key={p.pergunta}>{p.pergunta}</li>)}</ul>
                <a href={urlPerguntas(n.slug as NormaId)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver todas<span className="sr-only"> as perguntas sobre {n.nome}</span></a>
              </div>}
              <button type="button" className="botao mt-auto" onClick={() => setFora(seguindo ? [...fora, n.slug] : fora.filter((x) => x !== n.slug))}>
                {seguindo ? 'Desacompanhar' : 'Voltar a acompanhar'}<span className="sr-only"> {n.nome}</span>
              </button>
            </li>
          })}
        </ul>
      </Secao>

      <Secao id="areas" titulo="Áreas com normas pendentes">
        <p className="text-sm">{DADOS_REAIS} Área sugerida de cada obrigação das normas acompanhadas, com prazos contados até hoje.</p>
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
          {areas.map((a) => <li key={a.area} className="cartao flex flex-col gap-1 p-4 text-sm">
            <strong className="text-base">{a.area}</strong>
            <span className={`inline-flex items-center gap-2 ${a.vencidas ? 'num-problema font-semibold' : 'text-ink-soft'}`}><span aria-hidden="true" className={`ponto ${a.vencidas ? 'ponto-problema' : ''}`} />{a.vencidas} vencidas</span>
            <span className="inline-flex items-center gap-2 text-ink-soft"><span aria-hidden="true" className="ponto" />{a.aVencer} a vencer</span>
            <span className="inline-flex items-center gap-2 text-ink-soft"><span aria-hidden="true" className="ponto ponto-certo" />{a.recorrentes} em execução (recorrentes)</span>
          </li>)}
        </ul>
        {!areas.length && <div className="vazio text-sm"><Inbox aria-hidden="true" className="h-6 w-6" />Nenhuma área com obrigação vencida, a vencer ou recorrente nas normas acompanhadas.</div>}
      </Secao>

      <Secao id="sistemas" titulo="Sistemas acoplados" demo faixa>
        <p className="text-sm">Datas e conexões fictícias. Só a exportação para o SharePoint gera um arquivo de verdade (as tarefas do plano, em CSV).</p>
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
          {SISTEMAS.map((s) => {
            const on = ativo(s.id)
            return <li key={s.id} className="cartao flex flex-col gap-1.5 p-4 text-sm">
              <strong className="text-base">{s.sistema}</strong>
              <span className="font-semibold text-bronze-deep">Conexão fictícia</span>
              <span>{s.conexao}</span>
              <span>Conectado desde {dataBR(s.desde)} (data fictícia)</span>
              <span>Status: <Status s={on ? 'Ativo' : 'Desativado'} /></span>
              {s.id === 'sharepoint' && <button type="button" className="botao" onClick={() => baixar('tarefas-todas-as-areas.csv', `﻿${tarefasCsv(blocos, null)}`, 'text/csv;charset=utf-8')}><Download aria-hidden="true" className="h-4 w-4" />Exportar tarefas para o SharePoint</button>}
              <button type="button" className="botao" onClick={() => setLigados({ ...ligados, [s.id]: !on })}>{on ? 'Desativar' : 'Ativar'}<span className="sr-only"> {s.sistema}</span></button>
            </li>
          })}
        </ul>
      </Secao>

    </main>
  </LayoutDemo>
}

/** Time no topo: você (quem está acessando) destacado primeiro, o time de exemplo e quem foi adicionado neste navegador. */
function Time({ areas }: { areas: AreaPendente[] }) {
  const [extras, setExtras] = useLocal<Integrante[]>('athenix:demo:time', [])
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState('')
  const [areaNova, setAreaNova] = useState<string>(AREAS_DO_TIME[0])
  const { quadro } = useQuadro()
  const abertas = useMemo(() => abertasPorPessoa(quadro), [quadro])
  const adicionar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const r = adicionarIntegrante(extras, { nome: String(f.get('nome') ?? ''), cargo: String(f.get('cargo') ?? ''), area: String(f.get('area') ?? '') })
    if (!r.lista) { setErro(r.erro); return }
    setExtras(r.lista)
    setErro('')
    setAberto(false)
  }
  const botao = <button type="button" className="botao botao-escuro" aria-expanded={aberto} aria-controls="novo-integrante" onClick={() => { setAberto(!aberto); setErro('') }}>
    <UserPlus aria-hidden="true" className="h-4 w-4" />Adicionar integrante
  </button>
  return <Secao id="time" titulo="Seu time" demo acao={botao}>
    {aberto && <form id="novo-integrante" onSubmit={adicionar} className="cartao grid gap-3 p-4 text-[15px] sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <label className="flex flex-col gap-1 font-semibold">Nome<input name="nome" required minLength={2} maxLength={LIMITE_CAMPO} autoComplete="off" className="min-h-11 px-3 font-normal" /></label>
      <label className="flex flex-col gap-1 font-semibold">Cargo<input name="cargo" maxLength={LIMITE_CAMPO} autoComplete="off" placeholder="Opcional" className="min-h-11 px-3 font-normal" /></label>
      <Seletor rotulo="Área" name="area" valor={areaNova} onChange={setAreaNova} larguraMin="w-full" opcoes={AREAS_DO_TIME.map((a) => ({ valor: a, rotulo: a }))} />
      <span className="flex gap-2"><button type="submit" className="botao botao-escuro">Adicionar</button><button type="button" className="botao" onClick={() => setAberto(false)}>Cancelar</button></span>
      <p role="alert" className="num-problema text-sm sm:col-span-4">{erro}</p>
    </form>}
    <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
      <li className="cartao cartao-destaque flex items-center gap-3 p-3 text-sm" aria-label="Você, acessando agora">
        <span aria-hidden="true" className="numero-passo h-11 w-11"><UserRound className="h-5 w-5" /></span>
        <span className="flex min-w-0 flex-1 flex-col"><strong className="flex flex-wrap items-center gap-2">{VOCE.nome}<span className="pilula pilula-certo text-xs">acessando agora</span></strong><span>{VOCE.cargo} · {VOCE.area}</span><span className="font-semibold">{situacaoDaArea(VOCE.area, areas)}</span><ContagemTarefas n={abertas.get(VOCE.nome) ?? 0} /></span>
      </li>
      {TIME.map((p) => <Pessoa key={p.nome} p={p} areas={areas} nota="pessoa fictícia" tarefas={abertas.get(p.nome) ?? 0} />)}
      {extras.map((p) => <Pessoa key={p.nome} p={p} areas={areas} nota="adicionado neste navegador" tarefas={abertas.get(p.nome) ?? 0} remover={() => setExtras(extras.filter((x) => x !== p))} />)}
    </ul>
    <p className="text-xs text-ink-soft">Sem login nesta demonstração: “Você” é um perfil de exemplo. Quem você adiciona fica só neste navegador; a situação vem das áreas com normas pendentes e as tarefas abertas, do quadro de Tarefas.</p>
  </Secao>
}

/** Issues abertas da pessoa no quadro de Tarefas, com link para ele. */
function ContagemTarefas({ n }: { n: number }) {
  return <a href="/demo/tarefas" className={`pilula pilula-mini mt-1 self-start ${n ? 'pilula-certo' : ''}`}>{n} {n === 1 ? 'tarefa aberta' : 'tarefas abertas'}</a>
}

function Pessoa({ p, areas, nota, tarefas, remover }: { p: Integrante; areas: AreaPendente[]; nota: string; tarefas: number; remover?: () => void }) {
  return <li className="cartao flex items-center gap-3 p-3 text-sm">
    <span aria-hidden="true" className="numero-passo h-11 w-11">{iniciais(p.nome)}</span>
    <span className="flex min-w-0 flex-1 flex-col"><strong>{p.nome} <span className="text-xs font-semibold text-ink-soft">({nota})</span></strong><span>{p.cargo} · {p.area}</span><span className="font-semibold">{situacaoDaArea(p.area, areas)}</span><ContagemTarefas n={tarefas} /></span>
    {remover && <button type="button" className="botao-tema" aria-label={`Remover ${p.nome}`} data-dica="Remover" onClick={remover}><X aria-hidden="true" className="h-4 w-4" /></button>}
  </li>
}

function Acoes() {
  const [lupa, setLupa] = useState(false)
  const [termo, setTermo] = useState('')
  return <div className="flex flex-col gap-3">
    {/* items-start: o texto de ajuda embaixo do Anexar não pode esticar o botão de Buscar (mesma altura). */}
    <div className="flex flex-wrap items-start gap-2">
      <UploadNorma />
      {radar && <button type="button" className="botao" aria-expanded={lupa} aria-controls="radar" onClick={() => setLupa(!lupa)}><Search aria-hidden="true" className="h-4 w-4" />Buscar normas recentes</button>}
    </div>
    {radar && lupa && <div id="radar" className="cartao flex flex-col gap-3 p-4">
      <h3 className="text-base font-bold">Normas recentes da ANEEL no Diário Oficial que podemos acompanhar</h3>
      <label className="flex flex-col gap-1 text-sm font-semibold">Buscar por tipo, número ou ementa<input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} className="cartao min-h-11 px-3 font-normal" /></label>
      <ul className="flex flex-col gap-2 text-sm">
        {filtrarRadar(radar.atos, termo).map((a) => <li key={a.id} className="border-t border-line pt-2">
          <strong>{a.tipo} {a.numero}</strong> · {dataBR(a.data_publicacao)}{a.ja_processada ? ' · já processada' : ''}
          <p>{a.ementa}</p>
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Ver no Diário Oficial<span className="sr-only"> ({a.tipo} {a.numero})</span></a>
        </li>)}
      </ul>
      <p className="text-sm">Fonte: Diário Oficial via INLABS, últimos 4 meses.</p>
    </div>}
  </div>
}
