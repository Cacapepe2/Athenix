import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Download, Paperclip, Search } from 'lucide-react'
import { LayoutDemo } from './LayoutDemo'
import { FAQS, urlPerguntas } from '../plano/FaqNorma'
import { useHoje } from '../../hooks/useHoje'
import { dataBR, HOJE, SIM_INICIAL, type NormaId, type PlanoDados } from '../../content/plano'
import { urlPlanoCompleto } from '../../content/executivo'
import { brutos } from '../../content/planos-dados'
import { blocosDoPlano } from '../../content/filtros'
import { tarefasCsv } from '../../content/tarefas'
import { armazemDoNavegador } from '../../content/respostas'
import { contact } from '../../content/site'
import { areasPendentes, classeDoStatus, filtrarRadar, iniciais, normasDaDemo, situacaoDaArea, SISTEMAS, statusGeral, TIME, type IndiceNormas, type RadarInlabs, type StatusGeral } from '../../content/inicio'

// Os arquivos do gerador podem ainda não existir: o glob devolve {} e a página segue com o que há.
const indice = Object.values(import.meta.glob<IndiceNormas>('../../content/normas-index.json', { eager: true, import: 'default' }))[0]
const radar = Object.values(import.meta.glob<RadarInlabs>('../../content/radar-inlabs.json', { eager: true, import: 'default' }))[0]
// Os plano-*.json chegam antes do render (main.tsx carrega todos nesta rota; no build, entry-server.tsx); ordem do glob.
const NORMAS_DEMO = normasDaDemo(indice, Object.fromEntries(Object.entries(brutos as Record<string, PlanoDados>).sort(([a], [b]) => a.localeCompare(b))))

const BOAS_VINDAS = 'Bem-vindo. Aqui você confere a conexão da Athenix com seus sistemas, as normas que acompanhamos para você, as que recomendamos, seu time e quem responde por cada área, e o que está em execução ou atrasado. A Visão executiva e o Plano completo estão no menu ao lado.'
const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(contact.subject)}`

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

const AVISO_FICTICIO = 'Sistemas acoplados, datas de conexão, status e o time são exemplos para mostrar a interface: não há clientes nem integrações reais. Normas, deveres, prazos e áreas vêm do texto oficial das normas da ANEEL processado pelo Athenix. Nada do que você faz aqui é enviado.'
const DADOS_REAIS = 'Dados reais do plano gerado a partir da norma oficial.'

const Demonstracao = () => <span className="cartao px-2 py-0.5 text-sm font-semibold text-bronze-deep">Demonstração · dados fictícios</span>
const Status = ({ s }: { s: StatusGeral }) => <strong className={`rounded-card px-2 py-0.5 ${classeDoStatus(s)}`}>{s}</strong>

function Secao({ id, titulo, demo, children }: { id: string; titulo: string; demo?: boolean; children: ReactNode }) {
  return <section id={id} aria-labelledby={`titulo-${id}`} className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-3 border-b-[length:var(--borda-titulo)] border-obsidian pb-2">
      <h2 id={`titulo-${id}`} className={demo ? 'text-xl font-bold' : 'text-[28px] leading-tight font-bold'}>{titulo}</h2>
      {demo && <Demonstracao />}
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
      <span>{hoje ? dataBR(hoje) : 'hoje'}</span>
      <span>Status dos sistemas: <Status s={status} /> <span className="text-ink-soft">(demonstração · dados fictícios)</span></span>
    </header>
    <main id="conteudo" className="mx-auto flex max-w-[1100px] flex-col gap-10 px-4 pt-6 pb-12 sm:px-8">
      <h1 className="sr-only">Home da demonstração Athenix</h1>
      <p className="text-[15px] leading-snug">{BOAS_VINDAS}</p>
      <p className="cartao -mt-6 bg-status-pendente p-4 text-[15px] leading-snug text-obsidian"><strong>Demonstração com dados fictícios.</strong> {AVISO_FICTICIO}</p>

      <Secao id="normas" titulo="Normas que a Athenix acompanha para você">
        <p className="text-sm">{DADOS_REAIS}</p>
        <Acoes />
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
          {NORMAS_DEMO.map((n) => {
            const seguindo = !fora.includes(n.slug)
            const faq = FAQS[n.slug as NormaId]
            return <li key={n.slug} className="cartao flex flex-col gap-2 p-4">
              <a href={urlPlanoCompleto(n.slug as NormaId)} className="inline-flex min-h-11 items-center text-lg leading-tight font-bold underline underline-offset-4">{n.nome}</a>
              <span className="text-sm">{n.rotuloData} {dataBR(n.data)} · <strong>{n.deveres}</strong> deveres</span>
              {!seguindo && <span className="text-sm font-semibold">Fora do acompanhamento</span>}
              {n.resumo && <p className="text-sm"><span className="font-semibold text-bronze-deep">{n.resumo.rotulo}:</span> {n.resumo.texto}</p>}
              {faq && <div className="text-sm">
                <h3 className="font-semibold">Perguntas frequentes</h3>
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
            <span className={a.vencidas ? 'font-semibold text-bronze-deep' : ''}>{a.vencidas} vencidas</span>
            <span>{a.aVencer} a vencer</span>
            <span>{a.recorrentes} em execução (recorrentes)</span>
          </li>)}
        </ul>
        {!areas.length && <p className="text-sm">Nenhuma área com obrigação vencida, a vencer ou recorrente nas normas acompanhadas.</p>}
      </Secao>

      <Secao id="sistemas" titulo="Sistemas acoplados" demo>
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

      <Secao id="time" titulo="Time fictício (exemplo)" demo>
        <p className="text-sm">Pessoas fictícias, sem fotos; a situação vem das áreas acima.</p>
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
          {TIME.map((p) => <li key={p.nome} className="cartao flex items-center gap-3 p-3 text-sm">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center bg-obsidian font-bold text-ivory" style={{ borderRadius: 'var(--raio-ponto)' }}>{iniciais(p.nome)}</span>
            <span className="flex flex-col"><strong>{p.nome} <span className="font-semibold text-bronze-deep">(pessoa fictícia)</span></strong><span>{p.cargo} · {p.area}</span><span className="font-semibold">{situacaoDaArea(p.area, areas)}</span></span>
          </li>)}
        </ul>
      </Secao>
    </main>
  </LayoutDemo>
}

function Acoes() {
  const [anexo, setAnexo] = useState(false)
  const [lupa, setLupa] = useState(false)
  const [termo, setTermo] = useState('')
  return <div className="flex flex-col gap-3">
    <div className="flex flex-wrap gap-2">
      <label className="botao focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-acento">
        <Paperclip aria-hidden="true" className="h-4 w-4" />Anexar norma (PDF)
        <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => setAnexo(!!e.currentTarget.files?.length)} />
      </label>
      {radar && <button type="button" className="botao" aria-expanded={lupa} aria-controls="radar" onClick={() => setLupa(!lupa)}><Search aria-hidden="true" className="h-4 w-4" />Buscar normas recentes</button>}
    </div>
    {anexo && <p role="status" className="cartao p-3 text-sm">Processamento disponível na versão local. Envie a norma e devolvemos o plano. <a href={mailto} className="font-semibold underline underline-offset-4">Falar com o time ({contact.email})</a></p>}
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
