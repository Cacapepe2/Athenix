import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Bot, Check, MessageCircle } from 'lucide-react'
import { armazemDoNavegador } from '../../content/respostas'
import type { BlocoPlano } from '../../content/filtros'
import { FERRAMENTAS } from '../../content/conectores'
import { aprovar, conversar, iniciar, lerSessoes, marcarPasso, passosQueEscrevem, responder, sugestoes, type AcaoExterna, type Sessao } from '../../content/agente'

// Agente da fase 0 no detalhe da issue (/demo/tarefas). Modo roteirizado, sem IA; conexões simuladas.
export const CHAVE_AGENTE = 'athenix:demo:agente:v1'

/** Sessões do agente por issue, guardadas só no navegador (lidas depois de montar, por causa da pré-renderização). */
export function useAgente() {
  const [sessoes, setSessoes] = useState<Record<string, Sessao>>({})
  useEffect(() => { setSessoes(lerSessoes(armazemDoNavegador()?.getItem(CHAVE_AGENTE) ?? null)) }, [])
  const salvar = (s: Sessao) => setSessoes((atual) => {
    const novo = { ...atual, [s.chave]: s }
    try { armazemDoNavegador()?.setItem(CHAVE_AGENTE, JSON.stringify(novo)) } catch { /* só nesta visita */ }
    return novo
  })
  return { sessoes, salvar }
}

const ORIGEM = { motor: '', ia: 'Sugestão (IA)', agente: '', pessoa: 'você' } as const

export function AgentePainel({ b, chave, sessao, salvar, aplicar }: { b: BlocoPlano; chave: string; sessao: Sessao | undefined; salvar: (s: Sessao) => void; aplicar: (a: AcaoExterna) => void }) {
  const [texto, setTexto] = useState('')
  const fim = useRef<HTMLLIElement>(null)
  useEffect(() => { fim.current?.scrollIntoView({ block: 'nearest' }) }, [sessao?.eventos.length])

  if (!sessao) return <section aria-label="Agente" className="flex flex-col gap-2 border-t border-line pt-4">
    <p className="text-sm text-ink-soft">O agente lê esta obrigação, procura no SharePoint e no Power BI, pergunta o que não souber e propõe um plano para você aprovar.</p>
    <button type="button" className="botao self-start" onClick={() => salvar(iniciar(b, chave))}><Bot aria-hidden="true" className="h-4 w-4" />Trabalhar com o agente</button>
  </section>

  const pergunta = sessao.fase === 'pergunta' ? sessao.perguntas[0] : undefined
  const escrevem = passosQueEscrevem(sessao)
  const mandar = (t: string) => { if (t.trim()) { salvar(conversar(b, sessao, t)); setTexto('') } }
  const enviar = (e: FormEvent) => { e.preventDefault(); mandar(texto) }
  const aprovarPlano = () => { const r = aprovar(sessao); salvar(r.sessao); r.acoes.forEach(aplicar) }

  return <section aria-label="Agente" className="flex flex-col gap-3 border-t border-line pt-4">
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 font-semibold"><Bot aria-hidden="true" className="h-4 w-4" />Agente</span>
      <span className="pilula pilula-mini">modo roteirizado, sem IA</span>
      <span className="pilula pilula-mini">conexões simuladas, dados fictícios</span>
    </div>

    <ol aria-label="O que o agente fez" className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1 text-sm">
      {sessao.eventos.map((e, i) => <li key={i} ref={i === sessao.eventos.length - 1 ? fim : undefined} className={e.quem === 'pessoa' ? 'self-end bg-stone px-3 py-1.5' : ''} style={e.quem === 'pessoa' ? { borderRadius: 'var(--raio)' } : undefined}>
        {e.ferramenta && <span className="mr-1.5 text-xs text-ink-soft">{FERRAMENTAS[e.ferramenta].servidor} · <span className="mono">{e.ferramenta}</span>{FERRAMENTAS[e.ferramenta].escreve && <strong className="num-certo"> · escreveu</strong>}<br /></span>}
        {e.quem === 'agente' && <span className="sr-only">Agente: </span>}
        {e.quem === 'pessoa' && <span className="sr-only">Você: </span>}
        {e.texto}
      </li>)}
    </ol>

    {pergunta && <div className="cartao flex flex-col gap-2 p-3" role="group" aria-labelledby="pergunta-agente">
      <p id="pergunta-agente" className="font-semibold">{pergunta.texto}</p>
      <div className="flex flex-wrap gap-2">
        {pergunta.opcoes.map((o) => <button key={o} type="button" className="seg" onClick={() => salvar(responder(b, sessao, o))}>{o}</button>)}
      </div>
    </div>}

    {sessao.plano.length > 0 && <div className="cartao flex flex-col gap-2 p-3">
      <p className="rotulo">{sessao.fase === 'plano' ? 'Plano proposto' : 'Plano'}</p>
      <ol className="flex flex-col gap-1.5 text-sm">
        {sessao.plano.map((p, i) => {
          const marcavel = sessao.fase === 'executado' && !p.ferramenta
          return <li key={i} className="flex items-start gap-2">
            {marcavel
              ? <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cor-certo)]" checked={p.feito} onChange={() => salvar(marcarPasso(sessao, i))} aria-label={`Passo ${i + 1} feito`} />
              : <span className="mono w-5 shrink-0 text-ink-soft">{p.feito ? <Check aria-label="feito" className="num-certo h-4 w-4" /> : `${i + 1}.`}</span>}
            <span className={p.feito ? 'text-ink-soft' : ''}>{p.texto}
              {p.ferramenta && FERRAMENTAS[p.ferramenta].escreve && <span className="pilula pilula-mini ml-1.5">escreve</span>}
              {ORIGEM[p.origem] && <span className="ml-1.5 text-xs font-semibold text-ink-soft">{ORIGEM[p.origem]}</span>}
            </span>
          </li>
        })}
      </ol>
      {sessao.fase === 'plano' && <button type="button" className="botao botao-certo self-start" onClick={aprovarPlano}>Aprovar plano{escrevem ? ` (${escrevem} ${escrevem > 1 ? 'ações escrevem' : 'ação escreve'})` : ''}</button>}
    </div>}

    <form onSubmit={enviar} className="campo-entrar flex items-center gap-2 p-1.5 pl-4">
      <MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-soft" />
      <label className="sr-only" htmlFor="chat-agente">Pergunte sobre o plano ou peça um ajuste</label>
      <input id="chat-agente" value={texto} onChange={(e) => setTexto(e.target.value)} className="min-h-11 min-w-0 flex-1 border-0 bg-transparent text-[15px] outline-none" placeholder={pergunta ? 'Responda com suas palavras ou tire uma dúvida' : 'Tire uma dúvida sobre o plano ou peça um ajuste'} autoComplete="off" />
      <button type="submit" className="botao botao-escuro h-11 w-11 shrink-0 justify-center p-0" aria-label="Enviar"><ArrowRight aria-hidden="true" className="h-5 w-5" /></button>
    </form>
    <ul aria-label="Sugestões de pergunta" className="flex flex-wrap gap-2">
      {sugestoes(sessao).map((t) => <li key={t}><button type="button" className="pilula text-sm font-semibold hover:bg-stone" onClick={() => mandar(t)}><span aria-hidden="true" className="inline-block h-1.5 w-1.5 bg-certo" style={{ borderRadius: 'var(--raio-pilula)' }} />{t}</button></li>)}
    </ul>
  </section>
}
