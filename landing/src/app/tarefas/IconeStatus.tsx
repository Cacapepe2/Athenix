import type { Coluna } from '../../content/quadro'

// Bolinha que vai se completando conforme a etapa: tracejada sem responsável, vazia em "A fazer", 1/3 e 2/3 nas
// etapas do meio, cheia com ✓ quando concluída. Cinza antes de começar, verde (cor "certo") depois.
const FRACAO: Record<Coluna, number> = { pendente: 0, 'a-fazer': 0, andamento: 1 / 3, revisao: 2 / 3, concluida: 1 }

/** Fatia de pizza a partir do topo, no sentido horário (raio 4 no centro de um quadro 16×16). */
function fatia(f: number) {
  const a = f * 2 * Math.PI
  return `M8 8 L8 4 A4 4 0 ${f > 0.5 ? 1 : 0} 1 ${(8 + 4 * Math.sin(a)).toFixed(3)} ${(8 - 4 * Math.cos(a)).toFixed(3)} Z`
}

/** `herdaCor`: usa a cor do texto em volta (dentro de uma pílula colorida, por exemplo). */
export function IconeStatus({ coluna, className = 'h-4 w-4', herdaCor = false }: { coluna: Coluna; className?: string; herdaCor?: boolean }) {
  const f = FRACAO[coluna]
  const cor = herdaCor ? '' : coluna === 'pendente' || coluna === 'a-fazer' ? 'text-ink-soft' : 'text-certo'
  return <svg viewBox="0 0 16 16" aria-hidden="true" className={`shrink-0 ${cor} ${className}`}>
    {f === 1
      ? <><circle cx="8" cy="8" r="7" fill="currentColor" /><path d="M5 8.2 7.1 10.2 11 6.2" fill="none" stroke="var(--cor-superficie)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>
      : <><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={coluna === 'pendente' ? '2.2 2' : undefined} />
        {f > 0 && <path d={fatia(f)} fill="currentColor" />}</>}
  </svg>
}
