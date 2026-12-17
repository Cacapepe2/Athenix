import { LinkFonte } from '../../shared/ui/LinkFonte'
import { SeloPreliminar, ValorInfracao } from '../../shared/ui/ValorInfracao'
import { useEffect, useRef, useState } from 'react'
import { MousePointerClick } from 'lucide-react'
import { NORMA_PADRAO, NORMAS, norma as dadosDa, prazoCurto, tituloCurto, prazos, queda, textoContagem, top5, urlPlanoCompleto, urlRelatorio, valorGeral, type LinhaTop5 } from '../../content/executivo'
import { RespostasProvider, useRespostas } from '../plano/Respostas'
import { LayoutDemo } from '../demo/LayoutDemo'
import { Resultados } from './Resultados'
import { prontidao } from '../../content/prontidao'
import { paginaDaNorma } from '../../content/metadados'
import { useFeitas } from '../plano/Caminho'
import { ondeEstou, ordenarRota } from '../../content/rota'
import { textoDeveresCriados } from '../../content/comparacao'
import { brlCurto, dataBR, HOJE, normaDaUrl, pct, textoVencidas, type NormaId, type Simulacao } from '../../content/plano'

// Visão executiva (/demo/executivo): três números e até cinco blocos clicáveis; no fim, os Resultados
// (o que a empresa já cumpriu, em todas as normas: ./Resultados.tsx). Muito pouco texto; o resto
// fica no plano completo. Todos os números vêm de content/executivo.ts (planos gerados pelo motor).
const MODO = 'preliminar' as const
const PORTE_PADRAO = 'media'
const GRANDE = 'block self-baseline text-[length:var(--tamanho-numero)] leading-[0.95] font-bold'
const GRANDE_4 = 'block self-baseline text-[length:var(--tamanho-numero-4)] leading-[0.95] font-bold' // com o 4º número a linha tem 4 colunas
const LEGENDA = 'text-[17px] font-semibold'
const DETALHE = 'text-xs'
// Cada coluna ocupa as mesmas três linhas (número, legenda, detalhe), então números e textos começam na mesma altura.
const COLUNA_NUMERO = 'row-span-3 mt-6 grid grid-rows-subgrid first:mt-0 lg:mt-0'

const valorDoBloco = (l: LinhaTop5) => (l.valor?.reais != null ? brlCurto(l.valor.reais) : 'a enquadrar')

export function ExecutivoPage() {
  const [normaId, setNormaId] = useState<NormaId>(normaDaUrl)
  return <LayoutDemo atual="executivo"><RespostasProvider norma={normaId}><Executiva normaId={normaId} setNormaId={setNormaId} /></RespostasProvider></LayoutDemo>
}

function Executiva({ normaId, setNormaId }: { normaId: NormaId; setNormaId: (id: NormaId) => void }) {
  const { respostas } = useRespostas()
  const [porteId, setPorteId] = useState(PORTE_PADRAO)
  const [aberto, setAberto] = useState<string | null>(null)
  const [ultimo, setUltimo] = useState<string | null>(null) // o painel, ao fechar, mantém o último conteúdo
  const n = dadosDa(normaId)
  const p = n.dados
  const faixa = p.simulador.faixas.find((f) => f.id === porteId) ?? p.simulador.faixas[1]
  const sim: Simulacao = { base: faixa.base, faturamento: null }
  const v = valorGeral(p, sim, MODO)
  const q = queda(p, sim, MODO)
  const hoje = HOJE
  const pz = prazos(p, hoje)
  const linhas = top5(normaId, sim, MODO, 5, hoje)
  const sel = linhas.find((l) => l.id === ultimo) ?? null
  const painelRef = useRef<HTMLDivElement>(null)
  const blocos = useRef<Record<string, HTMLButtonElement | null>>({})
  // Ao abrir, traz o painel para a tela (no celular ele fica abaixo dos cinco blocos).
  useEffect(() => {
    if (aberto) painelRef.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [aberto])
  const preliminar = v?.origem === 'sugerido'
  const pr = prontidao(p, respostas, sim, MODO) // o quarto número só aparece depois de marcar provas no plano
  const grande = pr.algumaMarcada ? GRANDE_4 : GRANDE

  const trocarNorma = (id: NormaId) => {
    const meta = paginaDaNorma('/demo/executivo', id, dadosDa(id).rotulo)
    const url = new URL(meta.url, location.origin).href
    document.title = meta.title
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url)
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
    for (const campo of ['title', 'description'] as const) {
      for (const tag of document.querySelectorAll(`meta[name="${campo}"],meta[property="og:${campo}"],meta[name="twitter:${campo}"]`)) {
        tag.setAttribute('content', meta[campo])
      }
    }
    setNormaId(id)
    setAberto(null)
    setUltimo(null)
    const q = new URLSearchParams(location.search)
    if (id === NORMA_PADRAO) q.delete('norma')
    else q.set('norma', id)
    history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`)
  }
  const alternar = (id: string) => {
    setAberto(aberto === id ? null : id)
    setUltimo(id)
  }

  return <main id="executivo" className="mx-auto flex max-w-[1440px] flex-col gap-10 px-4 pt-6 pb-12 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="rotulo">Visão executiva</p>
        <h1 className="text-[28px] leading-tight font-bold">Visão executiva · {n.rotulo}</h1>
        <p className="text-sm">Plano de ação gerado pelo Athenix a partir do texto oficial da norma, para uma <strong>distribuidora ilustrativa (não é empresa real)</strong>: valores ilustrativos, em validação.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3.5">
        <div role="group" aria-label="Norma" className="flex">
          {NORMAS.map((x) => <button key={x.id} type="button" className="seg" aria-pressed={normaId === x.id} onClick={() => trocarNorma(x.id)}>{x.rotulo.replace('/2025', '').replace('/2026', '')}</button>)}
        </div>
        <div role="group" aria-label="Porte da distribuidora (receita operacional líquida anual)" className="flex">
          {p.simulador.faixas.map((x) => <button key={x.id} type="button" className="seg" aria-pressed={faixa.id === x.id} onClick={() => setPorteId(x.id)}>R$ {x.base / 1e9} bi</button>)}
        </div>
      </div>
    </header>

    {p.comparacao_anterior && <p aria-label="Resumo da comparação histórica" className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm"><strong>{textoDeveresCriados(p)}</strong><small className="text-xs">Base: Módulo 4 do PRODIST ({p.comparacao_anterior.resumo.sem_fonte} registros sem histórico anterior e {p.comparacao_anterior.resumo.divergencias_v3} com divergências entre a v3 e a RN)</small></p>}
    <section aria-label="Resumo" aria-live="polite" className={`cartao grid gap-x-8 gap-y-1.5 p-6 ${pr.algumaMarcada ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
      <div className={COLUNA_NUMERO}>
        <span className={`${grande} num-problema`}>{v?.reais != null ? <><span className="mr-2 text-[0.4em] align-baseline">R$</span>{brlCurto(v.reais).replace('R$ ', '')}</> : 'a enquadrar'}</span>
        <span className={`${LEGENDA} flex flex-wrap items-center gap-2`}>por infração{preliminar && <SeloPreliminar />}</span>
        <span className={DETALHE}>{v && `= ${pct(v.pct)} da receita anual`}</span>
      </div>
      <div className={COLUNA_NUMERO}>
        <span className={`${grande} ${q ? 'num-certo' : ''}`}>{q ? `−${Math.round(q.reducaoPct)}%` : '—'}</span>
        <span className={LEGENDA}>se corrigir antes da fiscalização</span>
        <span className={DETALHE}>cessar a infração e reparar o dano antes da fiscalização · art. 24, I, REN 846</span>
      </div>
      <div className={COLUNA_NUMERO}>
        {pz.vencidas > 0
          ? <><span className={`${grande} num-problema`}>{pz.vencidas}</span><span className={LEGENDA}>{textoVencidas(pz.vencidas).replace(/^\d+ /, '')}</span></>
          : pz.proximoMarco
            ? <><span className="block self-baseline text-[length:var(--tamanho-data-executiva)] leading-[0.95] font-bold">{dataBR(pz.proximoMarco.data)}</span><span className={LEGENDA}>próximo marco</span></>
            : pz.proxima
              ? <><span className={grande}>{pz.proxima.dias} dias</span><span className={LEGENDA}>até o próximo prazo</span></>
              : <><span className={grande}>—</span><span className={LEGENDA}>nenhum prazo a vencer</span></>}
        <span className={DETALHE}>{[
          pz.vencidas > 0 && pz.detalhes > 0 && `${pz.detalhes} ${pz.detalhes === 1 ? 'item de detalhe' : 'itens de detalhe'}`,
          pz.vencidas === 0 && pz.proximoMarco?.tipo,
          pz.contagem && textoContagem(pz.contagem),
        ].filter(Boolean).join(' · ')}</span>
      </div>
      {pr.algumaMarcada && <div className={COLUNA_NUMERO}><span className={`${grande} num-certo`}>{pr.geral.x} de {pr.geral.y}</span><span className={LEGENDA}>provas em mãos</span><span className={DETALHE}>checklist sugerido</span></div>}
    </section>
    <SeuCaminho normaId={normaId} />

    <section aria-labelledby="comece-por" className="flex flex-col gap-3.5">
      <div className="flex items-start gap-3">
        <MousePointerClick aria-hidden="true" className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-[20px] leading-tight font-bold sm:text-[24px]">Toque num item para ver o que fazer</p>
          <h2 id="comece-por" className="rotulo">Comece por</h2>
        </div>
        <span aria-hidden="true" className="mt-3.5 hidden flex-1 border-t border-line sm:block" />
      </div>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
        {linhas.map((l) => {
          const aberta = aberto === l.id
          const vencida = l.situacao === 'vencida'
          return <button key={l.id} ref={(el) => { blocos.current[l.id] = el }} type="button" data-problema={vencida} className="bloco flex min-h-[196px] flex-col gap-2.5 p-4 text-left" aria-expanded={aberta} aria-controls="painel" onClick={() => alternar(l.id)}>
            <span className={`inline-flex items-center gap-2 text-xs font-bold ${vencida ? 'num-problema' : ''}`}>
              <span aria-hidden="true" className={`ponto ${vencida ? 'ponto-problema' : ''}`} />{l.prazoCurto}
            </span>
            <span className="text-base leading-tight font-semibold" data-dica={l.titulo.endsWith('…') ? l.frase : undefined}>{l.titulo}</span>
            <span className="mt-auto"><ValorInfracao texto={valorDoBloco(l)} enquadrado={l.valor?.reais != null} preliminar={!!l.preliminar} className="text-[30px]" /></span>
            <span className="flex items-center justify-between border-t border-line pt-2.5 text-[13px] font-semibold">
              <span>{aberta ? 'Fechar' : 'Ver o que fazer'}</span><span aria-hidden="true" className="seta text-lg">{aberta ? '↑' : '↓'}</span>
            </span>
          </button>
        })}
      </div>

      <div id="painel" ref={painelRef} role="region" aria-label="Detalhes da obrigação" className="painel" data-aberto={aberto ? 'true' : 'false'}>
        <div className="painel-miolo" inert={!aberto}>
          {sel && <Painel l={sel} fechar={() => { setAberto(null); blocos.current[sel.id]?.focus() }} />}
        </div>
      </div>
    </section>

    <Resultados />

    <footer className="flex flex-wrap justify-between gap-3 border-t border-line pt-3.5 text-[13px]">
      <span className="min-w-0 flex-[1_1_420px] text-ink-soft">preliminar = enquadramento sugerido pela IA, aguarda revisão humana · títulos resumidos por IA · não é parecer jurídico · dias contados até {dataBR(hoje)}</span>
      <span className="flex flex-wrap gap-3"><a href={urlRelatorio(normaId)} className="botao botao-escuro">Baixar meu relatório</a><a href={urlPlanoCompleto(normaId)} className="botao">Plano completo →</a></span>
    </footer>
  </main>
}

const COLUNA = 'flex flex-col gap-2 border-r border-line px-6 py-5 last:border-r-0'
const TITULO_COLUNA = 'rotulo'

function Painel({ l, fechar }: { l: LinhaTop5; fechar: () => void }) {
  const p = dadosDa(l.normaId).dados
  return <div className="painel-in">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-6 py-5">
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
        <span className="text-[13px] font-semibold"><LinkFonte alvo sha256={dadosDa(l.normaId).dados.norma.sha256} trecho={l.trecho}>{l.dispositivo ?? 'dispositivo a confirmar'}</LinkFonte></span>
        <span className="text-[22px] leading-tight font-bold">{l.frase}</span>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href={l.link} className="botao">Detalhes no plano →</a>
        <button type="button" onClick={fechar} aria-label="Fechar detalhes" className="seg seg-destaque">Fechar ✕</button>
      </div>
    </div>
    <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
      <div className={COLUNA}>
        <span className={TITULO_COLUNA}>Prazo</span>
        <span className="text-lg font-bold">{l.prazoCurto}</span>
        {l.prazoBase && <span className="text-[13px]">{l.prazoBase}</span>}
      </div>
      <div className={COLUNA}>
        <span className={TITULO_COLUNA}>Gravidade e valor por infração</span>
        <span className="text-[15px]">{l.valor ? `${l.gravidadeRotulo} · ${l.preliminar ? 'sugerida pela IA, aguarda revisão humana' : 'identificada no texto'}` : 'gravidade a enquadrar'}</span>
        {l.barras.length > 0 && <span className="text-xs">Atenuantes do art. 24: valem se a infração cessar e o dano for reparado antes da fiscalização.</span>}
        {l.barras.map((b) => { const m = p.reducao.medidas.find((m) => m.dispositivo.toLowerCase() === b.rotulo.toLowerCase()); return <div key={b.rotulo} className="grid grid-cols-[70px_minmax(0,1fr)_72px] items-center gap-2 text-xs">
          <span>{m ? <LinkFonte alvo sha256={m.sha256} trecho={m.trecho}>{b.rotulo}</LinkFonte> : b.rotulo}</span>
          <span className="block h-2 bg-trilho"><span className="barra" style={{ width: `${Math.max(b.fracao * 100, 2)}%`, background: b.cor === 'teto' ? 'var(--cor-barra-teto)' : b.cor === 'media' ? 'var(--cor-barra-media)' : 'var(--cor-barra-reducao)' }} /></span>
          <span className="text-right font-bold">{b.reais != null ? brlCurto(b.reais) : '—'}</span>
        </div> })}
      </div>
      <div className={COLUNA}>
        <span className={TITULO_COLUNA}>O que fazer</span>
        {l.fazer ? <span className="text-[15px] leading-snug"><span className="num-certo font-bold">✓</span> {l.fazer.texto} <span className="text-xs font-semibold">Sugestão</span></span> : <span className="text-[15px]">recomendação em revisão</span>}
        {l.evite && <span className="text-[15px] leading-snug num-problema">✕ {l.evite} <span className="text-xs font-semibold">Sugestão</span></span>}
        {l.proveCom && <span className="mt-1 text-[13px] leading-snug"><strong>Prove com:</strong> {l.proveCom}</span>}
      </div>
      {l.defesa.origem && <div className={COLUNA}>
        <span className={TITULO_COLUNA}>Defesa possível</span>
        <span className="text-[15px] leading-snug">{l.defesa.texto}</span>
        <span className="pilula self-start text-xs">{l.defesa.origem}</span>
      </div>}
    </div>
  </div>
}

/** "Você está aqui" e o próximo passo da rota (content/rota.ts), só depois de montar: dependem da data e do navegador. */
function SeuCaminho({ normaId }: { normaId: NormaId }) {
  const { feitas, pronto } = useFeitas(normaId)
  const obs = dadosDa(normaId).dados.obrigacoes
  const c = ondeEstou(obs, feitas)
  const proximo = ordenarRota(obs, feitas)[0]
  const contagem = <span className="flex flex-wrap items-center gap-2">
    <span className={`pilula ${c.vencidas ? 'pilula-problema' : ''}`}><span aria-hidden="true" className={`ponto ${c.vencidas ? 'ponto-problema' : ''}`} />{c.vencidas} vencidas</span>
    <span className="pilula pilula-certo"><span aria-hidden="true" className="ponto ponto-certo" />{c.emDia} em dia</span>
    {pronto && <span className={`pilula ${c.feitas ? 'pilula-certo' : ''}`}>{c.feitas} marcadas como feitas</span>}
  </span>
  return <section aria-label="Seu caminho nesta norma" aria-live="polite" className="cartao flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 text-sm">
    <span className="rotulo">Você está aqui</span>
    {contagem}
    {pronto && <span className="min-w-0 [overflow-wrap:anywhere]"><strong>Próximo passo:</strong> {proximo ? `${tituloCurto(proximo)} (${prazoCurto(proximo)})` : 'nada na rota'}</span>}
    <a href={`${urlPlanoCompleto(normaId)}#caminho`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver seu caminho →</a>
  </section>
}
