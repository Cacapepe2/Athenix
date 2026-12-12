// FAQ por norma: contrato com o gerador (landing/src/content/faq-<slug>.json). Lógica pura, testada em faq.test.ts;
// quem carrega os JSONs (import.meta.glob) é components/plano/FaqNorma.tsx. Nada aqui escreve conteúdo regulatório.
export interface CitacaoFaq { dever_id: string | null; dispositivo: string; trecho: string; conferido: boolean }
export interface PerguntaFaq { pergunta: string; resposta: string; citacoes: CitacaoFaq[] }
export interface FaqNorma { norma: string; rotulo: string; perguntas: PerguntaFaq[] }

/** Só citações com trecho literal conferido; pergunta sem nenhuma delas não é exibida.
 *  `dever_id` fora do plano vira null: o link para o dever quebraria. */
export function perguntasExibiveis(f: FaqNorma, deveres: Set<string>): PerguntaFaq[] {
  return f.perguntas
    .map((p) => ({
      ...p,
      citacoes: (p.citacoes ?? [])
        .filter((c) => c.trecho?.trim() && c.conferido === true)
        .map((c) => ({ ...c, dever_id: c.dever_id && deveres.has(c.dever_id) ? c.dever_id : null })),
    }))
    .filter((p) => p.pergunta?.trim() && p.resposta?.trim() && p.citacoes.length)
}

/** JSON-LD FAQPage das perguntas exibidas, com "<" escapado para não fechar o <script>. */
export const faqJsonLd = (ps: PerguntaFaq[]) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ps.map((p) => ({ '@type': 'Question', name: p.pergunta, acceptedAnswer: { '@type': 'Answer', text: p.resposta } })),
  }).replace(/</g, '\\u003c')
