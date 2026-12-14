import { useEffect, useMemo, useState } from 'react'
import { armazemDoNavegador } from '../../content/respostas'
import { carregarFeitas, salvarFeitas } from '../../content/rota'
import { blocosDoPlano } from '../../content/filtros'
import { HOJE, SIM_INICIAL, type NormaId } from '../../content/plano'
import { NORMAS } from '../../content/executivo'
import { TIME, VOCE, type Integrante } from '../../content/inicio'
import { CHAVE_QUADRO, comFeitas, feitasDaNorma, lerQuadro, quadroDeExemplo, type Quadro } from '../../content/quadro'

export const CHAVE_TIME = 'athenix:demo:time'

/** Quadro de tarefas e time, guardados só no navegador. Antes de montar (e na pré-renderização) vale o
 *  exemplo determinístico; depois, o que estiver guardado, já com o "marcar como feita" do plano. */
export function useQuadro() {
  const blocos = useMemo(() => blocosDoPlano(SIM_INICIAL, 'preliminar', HOJE), [])
  const exemplo = useMemo(() => quadroDeExemplo(blocos, [VOCE, ...TIME]), [blocos])
  const [quadro, setQuadroLocal] = useState<Quadro>(exemplo)
  const [extras, setExtras] = useState<Integrante[]>([])
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const a = armazemDoNavegador()
    let q = lerQuadro(a?.getItem(CHAVE_QUADRO) ?? null) ?? exemplo
    for (const n of NORMAS) q = comFeitas(q, n.id, carregarFeitas(a, n.id))
    setQuadroLocal(q)
    try { const t: unknown = JSON.parse(a?.getItem(CHAVE_TIME) ?? '[]'); if (Array.isArray(t)) setExtras(t as Integrante[]) } catch { /* sem time extra */ }
    setPronto(true)
  }, [exemplo])
  /** Grava o quadro e sincroniza as concluídas da norma com o "marcar como feita" do plano. */
  const setQuadro = (q: Quadro, norma?: NormaId) => {
    setQuadroLocal(q)
    const a = armazemDoNavegador()
    try { a?.setItem(CHAVE_QUADRO, JSON.stringify(q)) } catch { /* só nesta visita */ }
    if (norma) salvarFeitas(a, norma, feitasDaNorma(q, norma))
  }
  const pessoas = [VOCE, ...TIME, ...extras]
  return { blocos, quadro, setQuadro, pessoas, pronto }
}
