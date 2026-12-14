import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, LogIn, Mail, MailCheck } from 'lucide-react'
import { LogoMark } from '../../shared/ui/Logo'
import { BotaoTema } from '../demo/LayoutDemo'
import { destinoSeguro, LIMITE_EMAIL, mensagemDeErro, PROVEDORES, validarEmail, type Provedor } from '../../content/entrar'
import { supabase, useSessao } from './sessao'

// Login (/demo/entrar): Google, Microsoft ou link por e-mail, pelo Supabase Auth. Só entra quem foi
// convidado (cadastro desligado no Supabase). Visual do app: styles/DESIGN.md.
// Microsoft só aparece com VITE_LOGIN_MICROSOFT=ligado (depois de configurar o provedor Azure no Supabase).
const ATIVOS = PROVEDORES.filter((p) => p.id !== 'azure' || import.meta.env.VITE_LOGIN_MICROSOFT === 'ligado')
export function EntrarPage() {
  const { estado } = useSessao()
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState('')
  const [ocupado, setOcupado] = useState<Provedor | 'email' | null>(null)

  const destino = () => destinoSeguro(new URLSearchParams(location.search).get('volta'))
  const voltarAqui = () => `${location.origin}/demo/entrar${location.search}`

  useEffect(() => {
    // Erro devolvido pelo Supabase na volta do Google, da Microsoft ou do link (na query ou no hash).
    const p = new URLSearchParams(location.search + '&' + location.hash.slice(1))
    const descricao = p.get('error_description') ?? p.get('error')
    if (descricao) setErro(mensagemDeErro(descricao))
  }, [])
  useEffect(() => { if (estado === 'dentro') location.replace(destino()) }, [estado])

  const entrarCom = async (provedor: Provedor) => {
    const sb = supabase()
    if (!sb) return
    setErro(''); setOcupado(provedor)
    const { error } = await sb.auth.signInWithOAuth({ provider: provedor, options: { redirectTo: voltarAqui(), ...(provedor === 'azure' ? { scopes: 'email' } : {}) } })
    if (error) { setErro(mensagemDeErro(error.message)); setOcupado(null) }
  }
  const enviarLink = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const sb = supabase()
    const r = validarEmail(String(new FormData(e.currentTarget).get('email') ?? ''))
    if (!r.ok) { setEnviado(''); setErro(r.erro); return }
    if (!sb) return
    setErro(''); setOcupado('email')
    const { error } = await sb.auth.signInWithOtp({ email: r.email, options: { shouldCreateUser: false, emailRedirectTo: voltarAqui() } })
    setOcupado(null)
    if (error) { setEnviado(''); setErro(mensagemDeErro(error.message)); return }
    setEnviado(r.email)
  }

  const desligado = estado === 'desligado'
  return <div data-area="app" className="flex min-h-screen flex-col">
    <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
      <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-soft hover:text-obsidian"><ArrowLeft aria-hidden="true" className="h-4 w-4" />Site</a>
      <BotaoTema />
    </header>

    <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col items-center justify-center gap-8 px-4 pb-16">
      <div className="flex flex-col items-center gap-3 text-center">
        <LogoMark className="h-14 w-14" />
        <h1 className="text-[44px] leading-none font-bold sm:text-[52px]">Athenix<span className="sr-only"> · entrar</span></h1>
        <p className="text-lg">Da norma à <span className="num-certo font-semibold">rota</span>, <span className="num-problema font-semibold">antes do prazo</span></p>
        <p className="max-w-[40ch] text-[15px] leading-relaxed text-ink-soft">Entre para ver o plano das normas da ANEEL: o que a distribuidora deve fazer, quem faz e até quando.</p>
      </div>

      <section aria-labelledby="titulo-entrar" className="cartao flex w-full flex-col gap-4 p-5 sm:p-6">
        <h2 id="titulo-entrar" className="rotulo">Entrar</h2>
        {desligado && <p className="rounded-card border border-borda bg-stone p-3 text-sm">O login não está configurado neste ambiente. <a href="/demo/inicio" className="font-semibold underline">Abrir a demonstração</a></p>}
        <div className="flex flex-col gap-2.5">
          {ATIVOS.map((p) => <button key={p.id} type="button" disabled={desligado || ocupado !== null} className="botao min-h-12 w-full justify-center text-[15px] disabled:opacity-60" onClick={() => void entrarCom(p.id)}>
            <LogIn aria-hidden="true" className="h-5 w-5" />{ocupado === p.id ? 'Abrindo…' : p.rotulo}
          </button>)}
        </div>

        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-borda" /><span className="rotulo">ou receba um link no e-mail</span><span className="h-px flex-1 bg-borda" />
        </div>

        {enviado
          ? <div role="status" className="flex flex-col gap-2 rounded-card border border-borda bg-certo-fundo p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold num-certo"><MailCheck aria-hidden="true" className="h-5 w-5" />Link enviado para {enviado}</p>
            <p>Abra o e-mail neste aparelho e toque no link para entrar. Ele vale por pouco tempo.</p>
            <button type="button" className="botao self-start" onClick={() => setEnviado('')}>Usar outro e-mail</button>
          </div>
          : <form onSubmit={(e) => void enviarLink(e)} noValidate className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-semibold">E-mail de trabalho</label>
            <span className="campo-entrar flex items-center gap-2 p-1.5 pl-4">
              <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-soft" />
              <input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={LIMITE_EMAIL} placeholder="nome@distribuidora.com.br" disabled={desligado}
                aria-invalid={erro ? true : undefined} aria-describedby={erro ? 'erro-entrar' : undefined} className="min-h-11 min-w-0 flex-1 border-0 bg-transparent text-[15px] outline-none" />
              <button type="submit" disabled={desligado || ocupado !== null} className="botao botao-escuro h-11 w-11 shrink-0 justify-center p-0 disabled:opacity-60" aria-label="Enviar link de acesso"><ArrowRight aria-hidden="true" className="h-5 w-5" /></button>
            </span>
          </form>}

        {erro && <p id="erro-entrar" role="alert" className="num-problema text-sm font-semibold">{erro}</p>}
      </section>

      <p className="text-center text-xs leading-relaxed text-ink-soft">Acesso só para e-mails convidados. Normas, deveres e prazos vêm do texto oficial da ANEEL.</p>
    </main>
  </div>
}
