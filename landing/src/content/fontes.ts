import dados from './fontes-publicas.json' with { type: 'json' }
import { localizarCitacao } from './citacoes.ts'

/** Só cria link com localização registrada. Fragmentos resumidos exigem um único destino. */
export const fonteDaCitacao = (sha256: string, trecho: string | null | undefined): string | undefined =>
  localizarCitacao(dados.citacoes, sha256, trecho)
