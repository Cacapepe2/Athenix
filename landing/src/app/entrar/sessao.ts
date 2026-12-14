import { useEffect, useState } from 'react'
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'

// Sessão do Supabase Auth. Liga quando o build tem VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY
// (chave publicável: pode ir para o navegador). Sem elas (CI, testes, máquina local sem .env), o login
// fica desligado e a demo abre como antes.
const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

let cliente: SupabaseClient | null | undefined
/** O cliente só nasce no navegador (o HTML pré-renderizado não tem sessão). */
export function supabase(): SupabaseClient | null {
  if (cliente !== undefined) return cliente
  cliente = typeof window !== 'undefined' && URL_SUPABASE && CHAVE_PUBLICA
    ? createClient(URL_SUPABASE, CHAVE_PUBLICA, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    : null
  return cliente
}
export const loginLigado = Boolean(URL_SUPABASE && CHAVE_PUBLICA)

export type EstadoSessao = 'verificando' | 'fora' | 'dentro' | 'desligado'
export interface Usuario { email: string; nome: string; foto: string | null }

function usuarioDe(s: Session | null): Usuario | null {
  const u = s?.user
  if (!u?.email) return null
  const m = (u.user_metadata ?? {}) as Record<string, unknown>
  const nome = [m.full_name, m.name].find((x): x is string => typeof x === 'string' && x.trim() !== '') ?? u.email.split('@')[0]
  const foto = [m.avatar_url, m.picture].find((x): x is string => typeof x === 'string' && x.startsWith('https://')) ?? null
  return { email: u.email, nome, foto }
}

/** Estado do login nas telas da demo. Antes de montar (e no HTML pré-renderizado): "verificando" se o
 *  login está ligado, "desligado" se não. */
export function useSessao() {
  const [estado, setEstado] = useState<EstadoSessao>(loginLigado ? 'verificando' : 'desligado')
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  useEffect(() => {
    const sb = supabase()
    if (!sb) { setEstado('desligado'); return }
    const aplicar = (s: Session | null) => { const u = usuarioDe(s); setUsuario(u); setEstado(u ? 'dentro' : 'fora') }
    void sb.auth.getSession().then(({ data }) => aplicar(data.session))
    const { data } = sb.auth.onAuthStateChange((_evento, s) => aplicar(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return { estado, usuario }
}

/** Token da sessão atual, para chamadas à API (o servidor confere no Supabase). */
export async function tokenAtual(): Promise<string | null> {
  const sb = supabase()
  if (!sb) return null
  const { data } = await sb.auth.getSession()
  return data.session?.access_token ?? null
}

export async function sair() {
  await supabase()?.auth.signOut()
  location.assign('/demo/entrar')
}
