// "Buscar na norma" (diálogo da barra lateral da demo): busca por palavras nos deveres do plano, sem IA.
import type { Obrigacao } from './plano.ts'

type Dever = Pick<Obrigacao, 'id' | 'titulo_completo' | 'contexto' | 'trecho'>
const palavras = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((p) => p.length >= 3)

/** Os `n` deveres com mais palavras da consulta (prefixo, sem acento nem caixa, palavras de até 2 letras ignoradas)
 *  no título, no texto e no trecho citado. Dever sem trecho citado nunca volta. */
export function buscarNaNorma<T extends Dever>(deveres: T[], consulta: string, n = 3): T[] {
  const q = [...new Set(palavras(consulta))]
  if (!q.length) return []
  return deveres
    .filter((o) => o.trecho?.trim())
    .map((o) => {
      const tokens = palavras(`${o.titulo_completo} ${o.contexto} ${o.trecho}`)
      const achadas = q.map((w) => tokens.filter((t) => t.startsWith(w)).length)
      return { o, palavras: achadas.filter(Boolean).length, vezes: achadas.reduce((a, b) => a + b, 0) }
    })
    .filter((r) => r.palavras)
    .sort((a, b) => b.palavras - a.palavras || b.vezes - a.vezes)
    .slice(0, n)
    .map((r) => r.o)
}
