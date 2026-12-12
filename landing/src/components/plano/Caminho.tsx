import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Tag } from '../product/Tag'
import { LinkFonte } from '../ui/LinkFonte'
import { NORMAS, idDaObrigacao, prazoCurto, tituloCurto } from '../../content/executivo'
import { normaDaUrl, plano, planos, type NormaId, type Obrigacao } from '../../content/plano'
import { armazemDoNavegador } from '../../content/respostas'
import { carregarPlanos } from '../../content/carregar-planos'
import { carregarFeitas, conteudoDoPasso, diferencaRota, ondeEstou, ordenarRota, REGRA_ROTA, salvarFeitas, TAMANHO_ROTA, type Gps } from '../../content/rota'

// GPS da norma (gps-<slug>.json): opcional; o build não quebra sem ele e o conteúdo aparece quando for publicado.
const GPS = Object.values(import.meta.glob<Gps>('../../content/gps-*.json', { eager: true, import: 'default' }))
const gpsDa = (n: NormaId) => GPS.find((g) => g.norma === n) ?? null
const rotuloCurto = (n: NormaId) => NORMAS.find((x) => x.id === n)!.rotulo.replace(/\/20\d\d$/, '')
const CHAVE_ULTIMA = 'athenix:rota:ultima' // última rota mostrada nesta aba, para dizer o que mudou ao recalcular

/** O que a empresa marcou como feito, só depois de montar (o HTML pré-renderizado nunca traz dado do navegador). */
export function useFeitas(norma: NormaId) {
  const [feitas, setFeitas] = useState<string[]>([])
  const [pronto, setPronto] = useState<NormaId | null>(null)
  useEffect(() => { setFeitas(carregarFeitas(armazemDoNavegador(), norma)); setPronto(norma) }, [norma])
  useEffect(() => { if (pronto === norma) salvarFeitas(armazemDoNavegador(), norma, feitas) }, [feitas, pronto, norma])
  return { feitas, setFeitas, pronto: pronto === norma }
}

/** "Seu caminho nesta norma" (#caminho): onde a empresa está, os próximos passos e o que mudou ao recalcular. */
export function Caminho() {
  const norma = normaDaUrl()
  const { feitas, setFeitas, pronto } = useFeitas(norma)
  const rota = ordenarRota(plano.obrigacoes, feitas).slice(0, TAMANHO_ROTA)
  const c = ondeEstou(plano.obrigacoes, feitas)
  const [mudanca, setMudanca] = useState<{ entraram: string[]; sairam: string[] } | null>(null)
  const anterior = useRef<{ norma: NormaId; ids: string[] } | null>(null)
  const ids = rota.map((o) => o.id).join(',')
  useEffect(() => {
    if (!pronto) return
    const agora = { norma, ids: ids.split(',') }
    try { anterior.current ??= JSON.parse(sessionStorage.getItem(CHAVE_ULTIMA) ?? 'null') } catch { /* sem storage: só nesta visita */ }
    const antes = anterior.current
    if (antes) {
      // Trocou de norma: a rota inteira é outra (quem saiu é da norma anterior, com o nome dela).
      const d = antes.norma === norma ? diferencaRota(antes.ids, agora.ids) : { entraram: agora.ids, sairam: antes.ids }
      const titulos = (n: NormaId, xs: string[]) => xs.flatMap((id) => { const o = planos[n]?.obrigacoes.find((x) => x.id === id); return o ? [`${tituloCurto(o)}${n === norma ? '' : ` (${rotuloCurto(n)})`}`] : [] })
      // Os nomes de quem saiu podem ser de uma norma ainda não carregada nesta página.
      if (d.entraram.length || d.sairam.length) void carregarPlanos([antes.norma]).catch(() => {}).then(() => setMudanca({ entraram: titulos(norma, d.entraram), sairam: titulos(antes.norma, d.sairam) }))
    }
    anterior.current = agora
    try { sessionStorage.setItem(CHAVE_ULTIMA, JSON.stringify(agora)) } catch { /* idem */ }
  }, [ids, norma, pronto])
  // Com ?norma= a página renderiza do zero (main.tsx) e o navegador não rola sozinho até a âncora.
  useEffect(() => { if (location.hash === '#caminho') document.getElementById('caminho')?.scrollIntoView({ block: 'start' }) }, [])
  const marcar = (id: string, feito: boolean) => setFeitas((f) => (feito ? [...f, id] : f.filter((x) => x !== id)))
  const total = plano.obrigacoes.length
  const feitasObs = plano.obrigacoes.filter((o) => feitas.includes(o.id))

  return <section id="caminho" aria-labelledby="titulo-caminho" className="scroll-mt-6 space-y-6 print:hidden">
    <h2 id="titulo-caminho" className="border-b-[length:var(--borda-titulo)] border-obsidian pb-3 text-[32px] leading-none font-bold">Seu caminho nesta norma</h2>

    <div className="space-y-2">
      <h3 className="text-xl font-bold">Você está aqui</h3>
      {pronto ? <>
        <div aria-hidden="true" className="flex h-4 overflow-hidden rounded-card border border-obsidian">
          <span className="bg-obsidian" style={{ width: `${(c.feitas / total) * 100}%` }} />
          <span className="bg-acento" style={{ width: `${(c.vencidas / total) * 100}%` }} />
          <span className="bg-stone" style={{ width: `${(c.emDia / total) * 100}%` }} />
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-3 bg-obsidian" /><strong>{c.feitas}</strong> marcadas como feitas</li>
          <li className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-3 bg-acento" /><strong>{c.vencidas}</strong> vencidas</li>
          <li className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-3 border border-obsidian bg-stone" /><strong>{c.emDia}</strong> em dia</li>
        </ul>
        <p className="text-xs">De {total} obrigações. “Feita” é o que vocês marcaram neste navegador; nada é enviado.</p>
      </> : <p className="text-sm">Contando com a data de hoje e o que vocês marcaram neste navegador…</p>}
    </div>

    <div className="space-y-3">
      <h3 className="text-xl font-bold">Sua rota</h3>
      <p role="status" aria-live="polite" className="text-sm">{mudanca && <><strong>Recalculando rota.</strong>{mudanca.entraram.length > 0 && <> Entrou: {mudanca.entraram.join('; ')}.</>}{mudanca.sairam.length > 0 && <> Saiu: {mudanca.sairam.join('; ')}.</>}</>}</p>
      {rota.length ? <ol className="space-y-3">{rota.map((o, i) => <Passo key={o.id} o={o} n={i + 1} aberto={i === 0} marcar={marcar} pronto={pronto} />)}</ol>
        : <p className="text-[15px]">Tudo marcado como feito. Nada na rota.</p>}
      <p className="text-xs">{REGRA_ROTA}</p>
      {feitasObs.length > 0 && <div className="text-sm"><h4 className="font-bold">Marcadas como feitas ({feitasObs.length})</h4>
        <ul className="mt-1 space-y-1">{feitasObs.map((o) => <li key={o.id} className="flex flex-wrap items-center gap-x-3"><span>{tituloCurto(o)}</span><button type="button" className="botao" onClick={() => marcar(o.id, false)}>Voltar para a rota</button></li>)}</ul></div>}
    </div>
  </section>
}

function Passo({ o, n, aberto: inicial, marcar, pronto }: { o: Obrigacao; n: number; aberto: boolean; marcar: (id: string, feito: boolean) => void; pronto: boolean }) {
  const [aberto, setAberto] = useState(inicial)
  const k = conteudoDoPasso(plano, o, gpsDa(normaDaUrl()))
  const painel = `passo-${o.id}`
  return <li className="rounded-card border-[length:var(--borda-forte)] border-obsidian bg-white">
    <div className="flex flex-wrap items-start gap-3 p-4">
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center bg-obsidian font-semibold text-white">{n}</span>
      <div className="min-w-0 flex-1">
        <h4 className="text-base leading-snug font-semibold"><span className="sr-only">Passo {n}: </span><a href={`#${idDaObrigacao(o.id)}`} className="inline-flex min-h-11 items-center underline underline-offset-4 [overflow-wrap:anywhere]">{tituloCurto(o)}</a></h4>
        <p className="text-sm">{o.situacao === 'vencida' && <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-acento" />}{prazoCurto(o)} · área: {o.area}{o.area_origem === 'ia' ? ' (sugerida pela IA)' : ''}{o.dispositivo ? ` · ${o.dispositivo}` : ''}</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2 px-4 pb-4">
      <button type="button" className="botao" aria-expanded={aberto} aria-controls={painel} onClick={() => setAberto(!aberto)}>{aberto ? 'Fechar o que fazer' : 'Ver o que fazer'}</button>
      <button type="button" className="botao" disabled={!pronto} onClick={() => marcar(o.id, true)}>Marcar como feita</button>
    </div>
    <div id={painel} role="region" aria-label={`O que fazer: ${tituloCurto(o)}`} hidden={!aberto} className="grid gap-5 border-t border-line p-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
      {k.origem === 'gps' ? <>
        <p className="col-span-full flex flex-wrap items-center gap-2 text-sm"><Tag kind="ai" label={k.rotulo} /><span>Trecho da norma: “{k.ancora.trecho}” (<LinkFonte sha256={plano.norma.sha256} trecho={k.ancora.trecho}>{k.ancora.dispositivo}</LinkFonte>){k.ancora.conferido ? '' : ' · trecho ainda não conferido na fonte'}</span></p>
        <Bloco titulo="Passo a passo"><ol className="list-decimal space-y-1 pl-5">{k.passos.map((x) => <li key={x.n}>{x.acao} <span className="text-xs">({x.area})</span></li>)}</ol></Bloco>
        <Bloco titulo="O que evitar">{k.evitar.length ? <ul className="list-disc space-y-1 pl-5">{k.evitar.map((x) => <li key={x}>{x}</li>)}</ul> : <p>—</p>}</Bloco>
        <Bloco titulo="O que guardar de prova">{k.provas.length ? <ul className="list-disc space-y-1 pl-5">{k.provas.map((x) => <li key={x}>{x}</li>)}</ul> : <p>—</p>}</Bloco>
      </> : <>
        <Bloco titulo="O que recomendamos">{k.recomendamos.length ? <><ul className="list-disc space-y-1 pl-5">{k.recomendamos.map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-1 text-xs font-semibold">Sugestão (IA), aguarda revisão humana</p></> : <p>Recomendação em revisão</p>}</Bloco>
        <Bloco titulo="O que evitar">{k.evitar.length ? <><p>{k.evitar[0]}</p><p className="mt-1 text-xs font-semibold">Sugestão (IA), aguarda revisão humana</p></> : <p>—</p>}</Bloco>
        <Bloco titulo="Como provar">{k.provar ? <><p>{k.provar}</p><p className="mt-1 text-xs font-semibold">Sugestão</p></> : <p>Definir com a equipe responsável.</p>}</Bloco>
      </>}
    </div>
  </li>
}

const Bloco = ({ titulo, children }: { titulo: string; children: ReactNode }) => <div className="text-[15px] leading-snug"><h5 className="mb-1 text-[13px] font-bold">{titulo}</h5>{children}</div>
