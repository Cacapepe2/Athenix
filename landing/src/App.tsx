import { useEffect, type ReactNode } from 'react'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { handleAnchorClick } from './shared/lib/scroll'

export const isDemo = (path: string) => /^\/demo\/?$/.test(path)
export const isExecutivo = (path: string) => /^\/demo\/executivo\/?$/.test(path)
export const isInicio = (path: string) => /^\/demo\/inicio\/?$/.test(path)
export const isTarefas = (path: string) => /^\/demo\/tarefas\/?$/.test(path)

/** `home`, `demo`, `executivo`, `inicio` e `tarefas`: as páginas /, /demo, /demo/executivo, /demo/inicio e /demo/tarefas, passadas pelo ponto de entrada (no navegador, carregadas à parte). */
export default function App({ path = '/', home, demo, executivo, inicio, tarefas }: { path?: string; home?: ReactNode; demo?: ReactNode; executivo?: ReactNode; inicio?: ReactNode; tarefas?: ReactNode }) {
  const reduce = useReducedMotion() ?? false
  useEffect(() => {
    const onClick = (e: MouseEvent) => handleAnchorClick(e, reduce)
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [reduce])

  return (
    // reducedMotion="user": respeita prefers-reduced-motion em todas as animações do Motion.
    <MotionConfig reducedMotion="user">
      {isTarefas(path) ? tarefas : isInicio(path) ? inicio : isExecutivo(path) ? executivo : isDemo(path) ? demo : home}
    </MotionConfig>
  )
}
