import { useMemo, useState } from 'react'
import { ClipboardCopy, Download, Leaf, Megaphone, Scale, Zap } from 'lucide-react'
import { LayoutDemo } from '../demo/LayoutDemo'
import { NORMAS } from '../../content/executivo'
import type { BlocoPlano } from '../../content/filtros'
import { AVISO_RESULTADOS, fraseDoCompromisso, quadroComExemplo, resultados, resultadosCsv, textoParaComunicacao, totalFeitas, type CompromissoId } from '../../content/resultados'
import { useQuadro } from '../tarefas/useQuadro'

// Resultados (/demo/resultados): o que a empresa já cumpriu, por compromisso (energia, meio ambiente,
// consumidor, transparência), com textos prontos para comunicação e a lista com dispositivos para conferir.
// "Cumprida" = concluída no quadro de Tarefas (ou marcada como feita no plano). Lógica em content/resultados.ts.
const ICONE: Record<CompromissoId, typeof Zap> = { energia: Zap, 'meio-ambiente': Leaf, consumidor: Scale, transparencia: Megaphone }
const TEMAS = new Map<string, string | null>(NORMAS.flatMap((n) => n.dados.obrigacoes.map((o) => [`${n.id}:${o.id}`, o.tema] as const)))
const temaDe = (b: BlocoPlano) => TEMAS.get(`${b.norma}:${b.id}`) ?? null

function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  Object.assign(document.createElement('a'), { href: url, download: nome }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ResultadosPage() {
  return <LayoutDemo atual="resultados"><Resultados /></LayoutDemo>
}

function Resultados() {
  const { blocos, quadro, pronto } = useQuadro()
  const [exemplo, setExemplo] = useState(false)
  const [sujeito, setSujeito] = useState('Sua empresa')
  const [aviso, setAviso] = useState('')
  const q = useMemo(() => (exemplo ? quadroComExemplo(blocos, quadro, temaDe) : quadro), [exemplo, blocos, quadro])
  const r = useMemo(() => resultados(blocos, q, temaDe), [blocos, q])
  const total = totalFeitas(r)
  const quem = sujeito.trim() || 'Sua empresa'
  const normas = NORMAS.filter((n) => r.some((x) => x.feitas.some((f) => f.bloco.norma === n.id))).map((n) => n.rotulo)
  const texto = textoParaComunicacao(r, normas.length ? normas : NORMAS.map((n) => n.rotulo), quem)

  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setAviso('Texto copiado.') } catch { setAviso('Não deu para copiar aqui: use “Baixar texto”.') }
  }

  return <main id="resultados" className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pt-6 pb-12 sm:px-8">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="rotulo">Resultados</p>
        <h1 className="text-[28px] leading-tight font-bold">O que sua empresa já cumpriu</h1>
        <p className="max-w-[70ch] text-sm text-ink-soft">Cada obrigação concluída nas Tarefas (ou marcada como feita no plano) entra aqui, agrupada pelo que ela protege. Serve para mostrar resultado a quem não é do regulatório: diretoria, marketing, relatório de sustentabilidade.</p>
      </div>
      <div role="group" aria-label="Dados" className="flex">
        <button type="button" className="seg" aria-pressed={!exemplo} onClick={() => setExemplo(false)}>Do seu time</button>
        <button type="button" className="seg" aria-pressed={exemplo} onClick={() => setExemplo(true)}>Ver exemplo</button>
      </div>
    </header>

    {exemplo && <p className="pilula self-start text-sm">Exemplo: metade das obrigações de cada compromisso marcada como cumprida. Nada é gravado.</p>}

    {pronto && !total && !exemplo
      ? <div className="vazio text-sm">
        <strong className="text-base text-obsidian">Nenhuma obrigação concluída ainda.</strong>
        <span>Arraste um card para “Concluídas” nas Tarefas, ou marque como feita no plano completo, e o resultado aparece aqui.</span>
        <span className="flex flex-wrap justify-center gap-2"><a href="/demo/tarefas" className="botao">Ir para as Tarefas</a><button type="button" className="botao" onClick={() => setExemplo(true)}>Ver exemplo</button></span>
      </div>
      : <>
        <section aria-labelledby="titulo-total" className="flex flex-col gap-2">
          <h2 id="titulo-total" className="text-[22px] leading-snug font-bold">{quem} já cumpriu <span className="num-certo">{total}</span> {total === 1 ? 'obrigação' : 'obrigações'} das normas da ANEEL</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {NORMAS.map((n) => {
              const k = r.reduce((s, x) => s + x.feitas.filter((f) => f.bloco.norma === n.id).length, 0)
              return <li key={n.id} className={`pilula ${k ? 'pilula-certo' : ''}`}><strong>{k}</strong> na {n.rotulo}</li>
            })}
          </ul>
        </section>

        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {r.map((x) => {
            const Icone = ICONE[x.compromisso.id]
            const n = x.feitas.length
            return <li key={x.compromisso.id} className="cartao flex flex-col gap-3 bg-superficie p-4">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Icone aria-hidden="true" className="h-5 w-5 num-certo" />{x.compromisso.rotulo}</h3>
              <p className="flex items-baseline gap-2"><strong className={`text-[40px] leading-none ${n ? 'num-certo' : 'text-ink-soft'}`}>{n}</strong><span className="text-sm text-ink-soft">de {x.total} obrigações</span></p>
              <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-card bg-trilho"><span className="bg-certo" style={{ width: `${x.total ? (n / x.total) * 100 : 0}%` }} /></div>
              <p className="text-[15px] leading-snug font-semibold">“{fraseDoCompromisso(x.compromisso, n, quem)}”</p>
              <p className="text-xs text-ink-soft">Ex.: {x.compromisso.exemplos}.</p>
              {n > 0 && <details className="text-sm">
                <summary className="cursor-pointer font-semibold">Ver {n === 1 ? 'a obrigação' : `as ${n} obrigações`}</summary>
                <ul className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
                  {x.feitas.map((f) => <li key={`${f.bloco.norma}:${f.bloco.id}`} className="flex flex-col border-l-2 border-line pl-2">
                    <a href={f.bloco.link} className="leading-snug hover:underline">{f.bloco.titulo}</a>
                    <span className="text-xs text-ink-soft">{f.bloco.normaRotulo} · {f.bloco.dispositivo ?? 'dispositivo a confirmar'}{f.responsavel ? ` · ${f.responsavel}` : ''}</span>
                  </li>)}
                </ul>
              </details>}
            </li>
          })}
        </ul>

        <section aria-labelledby="titulo-comunicacao" className="cartao flex flex-col gap-4 bg-superficie p-5">
          <div className="flex flex-col gap-1">
            <h2 id="titulo-comunicacao" className="text-[20px] font-bold">Para comunicação</h2>
            <p className="text-sm text-ink-soft">Texto pronto para marketing ou relatório, e a lista com os dispositivos da norma para quem precisar conferir.</p>
          </div>
          <label className="flex max-w-md flex-col gap-1 text-sm font-semibold">Como chamar a empresa no texto
            <input value={sujeito} onChange={(e) => setSujeito(e.target.value)} maxLength={80} className="min-h-11 px-3 font-normal" />
          </label>
          <pre className="max-h-72 overflow-y-auto border-l-2 border-bronze pl-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{texto}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="botao" onClick={() => void copiar()}><ClipboardCopy aria-hidden="true" className="h-4 w-4" />Copiar texto</button>
            <button type="button" className="botao" onClick={() => baixar('resultados-athenix.txt', texto, 'text/plain;charset=utf-8')}><Download aria-hidden="true" className="h-4 w-4" />Baixar texto</button>
            <button type="button" className="botao" onClick={() => baixar('resultados-athenix.csv', `﻿${resultadosCsv(r)}`, 'text/csv;charset=utf-8')}><Download aria-hidden="true" className="h-4 w-4" />Baixar lista com dispositivos (CSV)</button>
          </div>
          <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold num-certo">{aviso}</p>
          <p className="text-xs text-ink-soft">{AVISO_RESULTADOS} Tudo fica neste navegador.</p>
        </section>
      </>}
  </main>
}
