// Teclado do seletor próprio (shared/ui/Seletor.tsx), no padrão "combobox só de seleção" da WAI-ARIA:
// setas, Home/End, PageUp/PageDown e busca pela primeira letra. Lógica pura, testada em seletor.test.ts.

/** Próxima opção ativa para uma tecla de navegação; null se a tecla não navega. Não dá a volta nas pontas. */
export function moverAtiva(atual: number, tecla: string, total: number): number | null {
  if (!total) return null
  const passo: Record<string, number> = { ArrowDown: atual + 1, ArrowUp: atual - 1, Home: 0, End: total - 1, PageDown: atual + 10, PageUp: atual - 10 }
  return tecla in passo ? Math.min(total - 1, Math.max(0, passo[tecla])) : null
}

const sem = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Busca por letras digitadas: a opção que começa com o texto, dando a volta. Uma letra procura a partir da
 *  seguinte (repetir a letra passa pelas opções); várias letras seguidas procuram a partir da atual. */
export function buscarPorTexto(rotulos: string[], texto: string, atual: number): number | null {
  const t = sem(texto)
  if (!t || !rotulos.length) return null
  const inicio = t.length > 1 ? atual : atual + 1
  for (let i = 0; i < rotulos.length; i++) {
    const k = (inicio + i) % rotulos.length
    if (sem(rotulos[k]).startsWith(t)) return k
  }
  return null
}
