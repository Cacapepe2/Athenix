import { useEffect, type ReactNode } from 'react'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { handleAnchorClick } from './shared/lib/scroll'

export const isDemo = (path: string) => /^\/demo\/?$/.test(path)
export const isExecutivo = (path: string) => /^\/demo\/executivo\/?$/.test(path)
export const isInicio = (path: string) => /^\/demo\/inicio\/?$/.test(path)
export const isTarefas = (path: string) => /^\/demo\/tarefas\/?$/.test(path)
export const isResultados = (path: string) => /^\/demo\/resultados\/?$/.test(path)
export const isEntrar = (path: string) => /^\/demo\/entrar\/?$/.test(path)

/** `home`, `demo`, `executivo`, `inicio`, `tarefas`, `resultados` e `entrar`: as páginas /, /demo, /demo/executivo, /demo/inicio, /demo/tarefas, /demo/resultados e /demo/entrar, passadas pelo ponto de entrada (no navegador, carregadas à parte). */
export default function App({ path = '/', home, demo, executivo, inicio, tarefas, resultados, entrar }: { path?: string; home?: ReactNode; demo?: ReactNode; executivo?: ReactNode; inicio?: ReactNode; tarefas?: ReactNode; resultados?: ReactNode; entrar?: ReactNode }) {
  const reduce = useReducedMotion() ?? false
  useEffect(() => {
    const onClick = (e: MouseEvent) => handleAnchorClick(e, reduce)
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [reduce])

  return (
    // reducedMotion="user": respeita prefers-reduced-motion em todas as animações do Motion.
    <MotionConfig reducedMotion="user">
      {isEntrar(path) ? entrar : isResultados(path) ? resultados : isTarefas(path) ? tarefas : isInicio(path) ? inicio : isExecutivo(path) ? executivo : isDemo(path) ? demo : home}
    </MotionConfig>
  )
}
