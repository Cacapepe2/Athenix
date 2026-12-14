import { motion } from 'motion/react'
import { ExternalLink, FileText, ListChecks, UsersRound } from 'lucide-react'
import { business } from '../../content/site'
import { Eyebrow, MaskedTitle, Reveal } from '../../shared/ui/Reveal'

const icons = [FileText, ListChecks, UsersRound]
const ease = [0.16, 1, 0.3, 1] as const

/** Logo depois do topo: os 3 passos, por que não é só um chat de IA e quem já ouvimos. */
export function BusinessSummary() {
  return (
    <section id="como-funciona" className="relative pt-6 pb-10 sm:pb-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <Eyebrow>{business.eyebrow}</Eyebrow>
            <MaskedTitle
              text={business.title}
              className="font-display mt-5 text-[2.1rem] leading-[1.08] text-obsidian sm:text-[2.6rem]"
            />
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-xl text-[1rem] leading-relaxed text-ink-soft lg:justify-self-end">{business.intro}</p>
          </Reveal>
        </div>

        {/* Grade com filetes de 1px: um painel único em vez de cartões soltos */}
        <ol className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
          {business.steps.map((item, i) => {
            const Icon = icons[i]
            return (
              <motion.li
                key={item.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                transition={{ duration: 0.8, ease, delay: i * 0.08 }}
                className="flex flex-col bg-ivory p-6"
              >
                <div className="flex items-center justify-between">
                  <Icon aria-hidden="true" strokeWidth={1.5} className="h-6 w-6 text-bronze-deep" />
                  <span className="font-display text-sm text-ink-soft tabular-nums">Passo {i + 1}</span>
                </div>
                <h3 className="font-display mt-6 text-[1.22rem] leading-[1.15] text-obsidian">{item.title}</h3>
                <p className="mt-3 text-[0.92rem] leading-relaxed text-ink-soft">{item.text}</p>
              </motion.li>
            )
          })}
        </ol>

        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-[1.6rem] leading-tight text-obsidian">{business.whyTitle}</h3>
            <ul className="mt-5 space-y-4">
              {business.why.map((w) => (
                <li key={w.title} className="border-l-2 border-bronze pl-4 text-[0.95rem] leading-relaxed text-ink-soft">
                  <strong className="text-obsidian">{w.title}.</strong> {w.text}
                </li>
              ))}
            </ul>
          </div>
          <figure>
            <h3 className="font-display text-[1.6rem] leading-tight text-obsidian">{business.proofTitle}</h3>
            <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-soft">{business.proof}</p>
            <a href={business.proofForm} target="_blank" rel="noopener noreferrer" className="botao mt-3 max-w-full whitespace-normal text-left">
              Ver formulário da pesquisa <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
            </a>
            <blockquote className="font-display mt-5 border-l-2 border-slate-blue pl-4 text-[1.3rem] leading-snug text-obsidian">
              “{business.quote}”
            </blockquote>
            <figcaption className="mt-3 pl-4 text-[0.85rem] text-ink-soft">— {business.quoteBy}</figcaption>
          </figure>
        </div>

        <p className="mt-8 inline-flex items-center gap-2 text-[0.78rem] text-bronze-deep">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-bronze-deep" />
          {business.note}
        </p>
      </div>
    </section>
  )
}
