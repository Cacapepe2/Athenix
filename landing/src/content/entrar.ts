// Login (/demo/entrar): Google, Microsoft ou link por e-mail, pelo Supabase Auth. Só entra quem foi
// convidado: o Supabase fica com cadastro desligado e os e-mails são convidados no painel. Lógica pura,
// testada em entrar.test.ts.

export type Provedor = 'google' | 'azure'
export const PROVEDORES: { id: Provedor; rotulo: string }[] = [
  { id: 'google', rotulo: 'Continuar com Google' },
  { id: 'azure', rotulo: 'Continuar com Microsoft' },
]
export const DESTINO_PADRAO = '/demo/inicio'
export const LIMITE_EMAIL = 254

/** E-mail plausível: um @, domínio com ponto, sem espaços, até 254 caracteres. */
export function validarEmail(texto: string): { ok: true; email: string } | { ok: false; erro: string } {
  const email = texto.trim().toLowerCase()
  if (!email) return { ok: false, erro: 'Informe seu e-mail.' }
  if (email.length > LIMITE_EMAIL) return { ok: false, erro: 'E-mail longo demais.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, erro: 'Confira o e-mail: falta o @ ou o domínio (ex.: nome@empresa.com.br).' }
  return { ok: true, email }
}

/** Para onde voltar depois de entrar: só telas da demo, no mesmo site (evita redirecionar para fora). */
export function destinoSeguro(volta: string | null): string {
  if (!volta || !/^\/demo(?:[/?#]|$)/.test(volta) || volta.startsWith('//') || /[\\\s]/.test(volta)) return DESTINO_PADRAO
  return volta.startsWith('/demo/entrar') ? DESTINO_PADRAO : volta
}

/** Mensagem para o erro que o Supabase devolve (na URL ou na resposta), sem repetir texto técnico. */
export function mensagemDeErro(descricao: string | null | undefined): string {
  const d = (descricao ?? '').toLowerCase()
  if (!d) return ''
  if (/signups? not allowed|not allowed for otp|user not found|not invited|database error saving new user/.test(d)) return 'Este e-mail não foi convidado para o Athenix. Peça acesso ao time.'
  if (/rate limit|too many|seconds/.test(d)) return 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'
  if (/expired|invalid|otp/.test(d)) return 'O link expirou ou já foi usado. Peça um novo.'
  if (/cancel|access_denied|denied/.test(d)) return 'O login foi cancelado.'
  return 'Não foi possível entrar agora. Tente de novo em instantes.'
}
