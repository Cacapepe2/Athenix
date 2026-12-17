// Posição da dica própria (shared/ui/Dicas.tsx): acima do elemento, ou abaixo se não couber; centrada e presa à
// janela com uma margem. Lógica pura, testada em dica.test.ts.
export interface Caixa { top: number; left: number; width: number; height: number }

const MARGEM = 8
const DISTANCIA = 8

export function posicaoDica(alvo: Caixa, dica: { width: number; height: number }, janela: { width: number; height: number }): { top: number; left: number; lado: 'acima' | 'abaixo' } {
  const cabeAcima = alvo.top - DISTANCIA - dica.height >= MARGEM
  const top = cabeAcima ? alvo.top - DISTANCIA - dica.height : Math.min(alvo.top + alvo.height + DISTANCIA, janela.height - MARGEM - dica.height)
  const centro = alvo.left + alvo.width / 2 - dica.width / 2
  const left = Math.max(MARGEM, Math.min(centro, janela.width - MARGEM - dica.width))
  return { top, left, lado: cabeAcima ? 'acima' : 'abaixo' }
}
