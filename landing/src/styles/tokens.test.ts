import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { temaDaUrl } from '../tema.ts'

const SRC = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const TOKENS = join(SRC, 'styles', 'tokens.css')

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome)
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho]
  })
}

// ---------- nada de cor, fonte ou raio fora de tokens.css ----------

const COR = /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])|\brgba?\(|\bhsla?\(/
const FONTE = /\b(?:Inter Tight|Helvetica|Arial|Georgia|Newsreader|Times New Roman|Roboto|Segoe UI)\b|font-family\s*:(?!\s*var\()/
const EXCECAO = /token-ok:\s*\S+/ // comentário explícito na mesma linha, com o motivo

test('nenhuma cor (hex, rgb, hsl) nem nome de fonte em landing/src fora de styles/tokens.css', () => {
  const achados: string[] = []
  for (const arq of arquivos(SRC)) {
    if (arq === TOKENS || !/\.(?:tsx?|css|html)$/.test(arq) || /\.test\.ts$/.test(arq)) continue
    readFileSync(arq, 'utf-8').split('\n').forEach((linha, i) => {
      if (EXCECAO.test(linha)) return
      if (COR.test(linha) || FONTE.test(linha)) achados.push(`${relative(SRC, arq).split(sep).join('/')}:${i + 1}: ${linha.trim().slice(0, 100)}`)
    })
  }
  assert.deepEqual(achados, [], `mova para styles/tokens.css:\n${achados.join('\n')}`)
})

test('raio e sombra: nada de rounded arbitrário nem sombra com cor fora dos tokens', () => {
  const achados: string[] = []
  for (const arq of arquivos(SRC)) {
    if (!/\.tsx$/.test(arq)) continue
    readFileSync(arq, 'utf-8').split('\n').forEach((linha, i) => {
      const pontinho = /\bh-(?:1\.5|2|3|4)\b[^"`]*\bw-(?:1\.5|2|3|4)\b|animate-ping|inset-0|absolute rounded-full/.test(linha)
      if ((/\brounded-\[|\bshadow-(?:\[|sm|md|lg|xl|2xl)|\bfont-serif\b|\btracking-\[|\buppercase\b/.test(linha) || (/\brounded-full\b/.test(linha) && !pontinho)) && !EXCECAO.test(linha)) achados.push(`${relative(SRC, arq)}:${i + 1}`)
    })
  }
  assert.deepEqual(achados, [])
})

// ---------- contraste dos pares de texto e fundo (WCAG, mínimo 4,5:1) ----------

function lerTokens(css: string): Map<string, Record<string, string>> {
  const blocos = new Map<string, Record<string, string>>()
  for (const [, seletor, corpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const vars: Record<string, string> = {}
    for (const [, nome, valor] of corpo.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[nome] = valor.trim()
    blocos.set(seletor.replace(/\/\*[\s\S]*?\*\//g, '').trim(), vars)
  }
  return blocos
}

function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const canais = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2]
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

const PARES: [string, string][] = [
  ['--cor-texto', '--cor-fundo'],
  ['--cor-texto-invertido', '--cor-texto'],
  ['--cor-destaque-texto', '--cor-fundo'],
  ['--cor-destaque', '--cor-fundo'],
  ['--cor-evite', '--cor-fundo'],
  ['--cor-texto', '--cor-hover'],
  ['--cor-destaque-texto', '--cor-hover'],
  ['--cor-texto-invertido', '--cor-destaque'],
  ['--cor-texto-invertido', '--cor-destaque-texto'],
  ['--cor-destaque-texto', '--cor-limpar-fundo'],
  ['--cor-destaque-texto', '--cor-limpar-hover'],
  ['--cor-barra-media', '--cor-fundo'],
  ['--cor-status-ativo-texto', '--cor-status-ativo-fundo'],
  ['--cor-status-pendente-texto', '--cor-status-pendente-fundo'],
  ['--cor-status-desativado-texto', '--cor-status-desativado-fundo'],
  ['--cor-texto', '--cor-pagina'],
  ['--cor-barra-media', '--cor-pagina'],
  ['--cor-barra-media', '--cor-hover'],
  ['--cor-certo', '--cor-superficie'],
  ['--cor-certo', '--cor-certo-fundo'],
  ['--cor-certo-texto-invertido', '--cor-certo'],
  ['--cor-problema', '--cor-superficie'],
  ['--cor-problema', '--cor-problema-fundo'],
  ['--cor-problema', '--cor-pagina'],
]

const css = readFileSync(TOKENS, 'utf-8')
const blocos = lerTokens(css)
const base = blocos.get(':root')!
const temas = [...blocos.entries()].filter(([sel]) => /\[data-tema=/.test(sel))

test('tokens.css tem o bloco base com todos os tokens pedidos', () => {
  for (const nome of ['--cor-fundo', '--cor-texto', '--cor-texto-invertido', '--cor-destaque', '--cor-destaque-texto', '--cor-evite', '--cor-linha-suave', '--cor-hover', '--cor-barra-teto', '--cor-barra-media', '--cor-barra-reducao', '--cor-trilho', '--fonte-base', '--raio', '--borda-forte', '--borda-titulo', '--sombra-hover', '--duracao-rapida', '--duracao-painel', '--curva']) assert.ok(base[nome], nome)
  assert.equal(base['--raio'], '6px')
})

for (const [nome, vars] of [[':root', base] as const, ...temas.map(([sel, v]) => [sel, { ...base, ...v }] as const)]) {
  test(`contraste ≥ 4,5:1 nos pares de texto e fundo (${nome})`, () => {
    for (const [fg, bg] of PARES) {
      const r = contraste(vars[fg], vars[bg])
      assert.ok(r >= 4.5, `${fg} sobre ${bg}: ${r.toFixed(2)}:1`)
    }
  })
}

test('tema escuro existe, troca o fundo e mantém o vermelho e o verde como cores', () => {
  const esc = temas.find(([sel]) => sel.includes('"escuro"'))
  assert.ok(esc, 'bloco [data-tema="escuro"]')
  assert.ok(luminancia(esc[1]['--cor-pagina']) < 0.02, 'fundo escuro')
  for (const nome of ['--cor-destaque', '--cor-problema', '--cor-certo']) assert.ok(esc[1][nome], nome)
})

test('telas da demo têm bordas finas e cantos maiores; a landing segue com o raio base', () => {
  const app = blocos.get('[data-area="app"]')
  assert.ok(app, 'bloco [data-area="app"]')
  assert.equal(app['--borda-forte'], '1px')
  assert.ok(parseInt(app['--raio-card']) >= 12)
})

test('tema alternativo existe e muda o destaque', () => {
  const alt = temas.find(([sel]) => sel.includes('"alternativo"'))
  assert.ok(alt, 'bloco [data-tema="alternativo"]')
  assert.notEqual(alt[1]['--cor-destaque'], base['--cor-destaque'])
})

test('?tema= só aceita nome simples (aplicado como data-tema)', () => {
  assert.equal(temaDaUrl('?tema=alternativo'), 'alternativo')
  assert.equal(temaDaUrl('?norma=ren1174&tema=alternativo'), 'alternativo')
  assert.equal(temaDaUrl(''), null)
  assert.equal(temaDaUrl('?tema=<script>'), null)
  assert.equal(temaDaUrl('?tema=a b'), null)
})

test('o tema alternativo é aplicado no <html> e removido sem o parâmetro', async () => {
  const { aplicarTema } = await import('../tema.ts')
  const doc = { documentElement: { dataset: {} as Record<string, string> } } as unknown as Document
  aplicarTema(doc, '?tema=alternativo')
  assert.equal(doc.documentElement.dataset.tema, 'alternativo')
  aplicarTema(doc, '')
  assert.equal(doc.documentElement.dataset.tema, undefined)
})

test('o escuro escolhido no botão vale nas telas da demo, não na landing; ?tema= tem prioridade', async () => {
  const { aplicarTema, escolherTema, temaSalvo, CHAVE_TEMA } = await import('../tema.ts')
  const dados: Record<string, string> = {}
  const a = { getItem: (k: string) => dados[k] ?? null, setItem: (k: string, v: string) => { dados[k] = v } }
  const doc = { documentElement: { dataset: {} as Record<string, string> } } as unknown as Document
  assert.equal(temaSalvo(a), 'claro')
  escolherTema('escuro', doc, a)
  assert.equal(dados[CHAVE_TEMA], 'escuro')
  assert.equal(doc.documentElement.dataset.tema, 'escuro')
  aplicarTema(doc, '', '/demo/executivo', a)
  assert.equal(doc.documentElement.dataset.tema, 'escuro')
  aplicarTema(doc, '', '/', a)
  assert.equal(doc.documentElement.dataset.tema, undefined)
  aplicarTema(doc, '?tema=alternativo', '/demo', a)
  assert.equal(doc.documentElement.dataset.tema, 'alternativo')
  escolherTema('claro', doc, a)
  assert.equal(doc.documentElement.dataset.tema, undefined)
  assert.equal(temaSalvo(a), 'claro')
  assert.equal(temaSalvo({ getItem: () => { throw new Error('bloqueado') }, setItem: () => {} }), 'claro')
})

test('o index.html aplica o tema salvo antes da primeira pintura, com a mesma chave', () => {
  const html = readFileSync(join(SRC, '..', 'index.html'), 'utf-8')
  assert.match(html, /athenix:tema/)
  assert.match(html, /\/demo/)
})

test('só o relatório imprime em paisagem (página nomeada); o resto do site imprime em retrato', () => {
  const css = readFileSync(join(SRC, 'index.css'), 'utf-8')
  assert.match(css, /@page relatorio\s*\{[^}]*A4 landscape/)
  assert.match(css, /page:\s*relatorio/)
  assert.doesNotMatch(css, /@page\s*\{/) // nenhuma regra global de página
})
