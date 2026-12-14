import { useState } from 'react'
import { Paperclip } from 'lucide-react'
import type { PlanoDados } from '../../content/plano'
import { tokenAtual } from '../entrar/sessao'

type Resultado = { arquivo: string; plano: PlanoDados; segundos: number }

export function UploadNorma() {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState<Resultado | null>(null)
  async function enviar(arquivo: File | undefined) {
    if (!arquivo || ocupado) return
    setErro(''); setResultado(null)
    if (arquivo.size > 2 * 1024 * 1024) { setErro('Envie um PDF de até 2 MB.'); return }
    setOcupado(true)
    try {
      const token = await tokenAtual()
      const r = await fetch('/api/processar', {
        method: 'POST', headers: { 'Content-Type': 'application/pdf', 'X-Athenix-Upload': '1', 'X-Filename': encodeURIComponent(arquivo.name), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: arquivo, signal: AbortSignal.timeout(60000),
      })
      const dados = await r.json()
      if (!r.ok) throw new Error(dados.erro || 'Não foi possível processar a norma.')
      setResultado(dados)
    } catch (e) {
      setErro(e instanceof Error && e.name !== 'TimeoutError' ? e.message : 'O processamento demorou mais que o esperado. Tente um PDF menor.')
    } finally { setOcupado(false) }
  }
  function baixar() {
    if (!resultado) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(resultado.plano, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'athenix-plano-anexado.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="flex flex-col gap-3">
    <label className="botao focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-acento">
      <Paperclip aria-hidden="true" className="h-4 w-4" />{ocupado ? 'Processando norma…' : 'Anexar norma (PDF)'}
      <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={ocupado} onChange={(e) => { void enviar(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
    </label>
    <p className="text-sm">Processamento real, sem chamada de IA. PDF com texto, até 2 MB e 60 páginas. Use apenas documentos públicos.</p>
    {ocupado && <p role="status" className="cartao p-3 text-sm">Lendo a norma e montando os deveres, prazos e evidências. Aguarde até 45 segundos…</p>}
    {erro && <p role="alert" className="cartao p-3 text-sm">{erro}</p>}
    {resultado && <section className="cartao flex flex-col gap-4 p-4" aria-label="Resultado da norma anexada">
      <h3 className="text-xl font-bold">Plano do arquivo anexado</h3>
      <p className="break-all">{resultado.arquivo} · processado em {resultado.segundos} s</p>
      <p><strong>{resultado.plano.obrigacoes.length} registros classificados como deveres da distribuidora</strong>. Classificação e prazos provisórios: revisão humana necessária.</p>
      <p className="text-sm">O arquivo é usado para processamento temporário. Não há nova interpretação de IA, GPS ou FAQ gerados nesta etapa. Valores existentes usam perfil ilustrativo, por infração.</p>
      <details><summary className="cursor-pointer font-semibold">Identificação da fonte</summary><p className="break-all text-sm">SHA-256: {resultado.plano.norma.sha256}</p></details>
      <button type="button" className="botao self-start" onClick={baixar}>Baixar plano completo (JSON)</button>
      <ul className="flex flex-col gap-3">
        {resultado.plano.obrigacoes.map((o) => <li key={o.id} className="border-t border-line pt-3">
          <details><summary className="cursor-pointer font-semibold">{o.dispositivo} · {o.titulo_completo}</summary>
            <p className="mt-2 text-sm">Área sugerida: {o.area} · Prazo: {o.prazo.data || o.prazo.texto || 'Sem prazo identificado'}</p>
            <blockquote className="mt-2 whitespace-pre-wrap border-l-2 border-line pl-3 text-sm">{o.trecho}</blockquote>
            {o.contexto && <p className="mt-2 text-sm">Contexto normativo: {o.contexto}</p>}
          </details>
        </li>)}
      </ul>
    </section>}
  </div>
}
