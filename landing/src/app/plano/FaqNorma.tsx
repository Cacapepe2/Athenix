import { planos, type NormaId } from '../../content/plano'
import { urlDetalhe, urlPlanoCompleto } from '../../content/executivo'
import { faqJsonLd, perguntasExibiveis, type FaqNorma, type PerguntaFaq } from '../../content/faq'
import { LinkFonte } from '../../shared/ui/LinkFonte'

// faq-<slug>.json pode ainda não existir: o glob devolve {} e nenhuma seção aparece. Só normas com plano.
export const FAQS: Partial<Record<NormaId, { rotulo: string; perguntas: PerguntaFaq[] }>> = Object.fromEntries(
  Object.values(import.meta.glob<FaqNorma>('../../content/faq-*.json', { eager: true, import: 'default' }))
    .flatMap((f) => {
      if (!Object.hasOwn(planos, f.norma)) return []
      const perguntas = perguntasExibiveis(f, new Set(planos[f.norma as NormaId].obrigacoes.map((o) => o.id)))
      return perguntas.length ? [[f.norma, { rotulo: f.rotulo, perguntas }]] : []
    }),
)

export const urlPerguntas = (norma: NormaId) => `${urlPlanoCompleto(norma)}#perguntas-frequentes`

/** Seção do Plano completo: perguntas e respostas abertas (texto no HTML pré-renderizado), cada uma com a citação literal. */
/** `dados`: só para o teste (FaqNorma.test.ts), que renderiza a fixture. */
export function FaqDaNorma({ norma, dados = FAQS[norma] }: { norma: NormaId; dados?: { rotulo: string; perguntas: PerguntaFaq[] } }) {
  const f = dados
  if (!f) return null
  return <section id="perguntas-frequentes" aria-labelledby="titulo-perguntas-frequentes" className="scroll-mt-6 rounded-card border border-line bg-white p-5 sm:p-7">
    <h2 id="titulo-perguntas-frequentes" className="font-display text-2xl sm:text-3xl">Perguntas frequentes sobre esta norma</h2>
    <p className="mt-2 text-sm font-semibold text-bronze-deep">{f.rotulo}</p>
    <ul className="mt-4 space-y-6">
      {f.perguntas.map((p) => <li key={p.pergunta} className="border-t border-line pt-4">
        <h3 className="text-lg font-bold">{p.pergunta}</h3>
        <p className="mt-2 text-[15px] leading-relaxed">{p.resposta}</p>
        {p.citacoes.map((c, i) => <figure key={i} className="mt-3">
          <blockquote className="border-l-2 border-bronze bg-white p-2 text-sm [overflow-wrap:anywhere]">“{c.trecho}”</blockquote>
          <figcaption className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink-soft">
            <LinkFonte sha256={planos[norma].norma.sha256} trecho={c.trecho}>{c.dispositivo}</LinkFonte>
            {c.dever_id && <a href={urlDetalhe(norma, c.dever_id)} className="inline-flex min-h-11 items-center underline underline-offset-4">Ver o dever<span className="sr-only"> ({c.dispositivo})</span></a>}
          </figcaption>
        </figure>)}
      </li>)}
    </ul>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd(f.perguntas) }} />
  </section>
}
