// Teste LOCAL (fora do npm test e do CI): procura texto cortado por CSS e citação terminada no meio da frase.
// Uso: npm run build && npm run check:cortes [URL]. Sem URL, sobe `vite preview` do dist/.
// Navegador: o Edge (ou Chrome) já instalado no Windows, via playwright-core; nada é baixado.
// Exceção: elementos com 1 px ou menos de altura/largura (sr-only e painéis recolhidos de propósito) e rolagem
// horizontal intencional (overflow auto/scroll não corta: só hidden/clip conta) ficam fora.
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Página de dever: a do relato original (citação longa, "faturamento subsequente") e a primeira da RN 1.137.
const obrigacoes = async (n) => JSON.parse(await readFile(new URL(`../src/content/plano-${n}.json`, import.meta.url), 'utf8')).obrigacoes
const longa = (await obrigacoes('ren1174')).find((o) => /faturamento subsequente/.test(o.titulo_completo ?? '')) ?? (await obrigacoes('ren1174'))[0]
const primeira = (await obrigacoes('rn1137'))[0]

let base = process.argv[2]
let servidor
if (!base) {
  const porta = 4179
  servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(porta), '--strictPort'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' })
  base = `http://localhost:${porta}`
  await new Promise((ok, erro) => {
    servidor.stdout.on('data', (d) => String(d).includes(String(porta)) && ok())
    servidor.on('exit', (c) => erro(new Error(`vite preview saiu (${c})`)))
  })
}

const PAGINAS = [
  ['/'],
  ['/demo/inicio'],
  ['/demo/executivo', '.bloco'],
  ['/demo/executivo?norma=ren1174', '.bloco'],
  ['/demo'],
  ['/demo?norma=ren1174'],
  [`/demo?item=${primeira.id}`, '#plano summary'],
  [`/demo?norma=ren1174&item=${longa.id}`, '#plano summary'],
]
const LARGURAS = [1920, 1440, 1366, 390]

// Roda dentro da página: devolve a lista de problemas.
function procurar() {
  const problemas = []
  const nome = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}` : ''} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)}"`
  const textoVisivel = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() && !n.parentElement.closest('[inert]')) return true
    return false
  }
  for (const el of document.body.querySelectorAll('*')) {
    if (!textoVisivel(el) || el.closest('[inert]')) continue
    const s = getComputedStyle(el)
    if (!el.checkVisibility({ visibilityProperty: true }) || el.clientHeight <= 1 || el.clientWidth <= 1) continue
    const corta = (o) => o === 'hidden' || o === 'clip'
    if (corta(s.overflowX) && el.scrollWidth > el.clientWidth + 1) problemas.push(`corte horizontal: ${nome(el)}`)
    if (corta(s.overflowY) && el.scrollHeight > el.clientHeight + 1) problemas.push(`corte vertical: ${nome(el)}`)
    if (s.textOverflow === 'ellipsis') problemas.push(`reticências por CSS: ${nome(el)}`)
    if (s.webkitLineClamp && s.webkitLineClamp !== 'none') problemas.push(`line-clamp: ${nome(el)}`)
    // Texto que vaza da tela (a página não rola na horizontal de propósito); folha sem filhos para não repetir os pais.
    if (!el.children.length && el.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !el.closest('[class*="overflow-x-auto"]')) problemas.push(`fora da tela: ${nome(el)}`)
  }
  // Citações: blockquote, q e trechos entre aspas curvas têm de terminar com pontuação ou "…".
  const citacoes = [...document.querySelectorAll('blockquote, q')]
  for (const el of document.body.querySelectorAll('span, p, td, li')) if (/^“[\s\S]*”$/.test(el.textContent.trim()) && !el.querySelector('blockquote, q')) citacoes.push(el)
  for (const el of citacoes) {
    if (!el.checkVisibility({ visibilityProperty: true })) continue
    const t = el.textContent.trim().replace(/[”"’»)\s]+$/, '')
    // "; e" e "; ou" fecham inciso de norma (texto literal), não são corte.
    if (t && !/([.!?…;:]|; (e|ou))$/.test(t)) problemas.push(`citação sem fim de frase: ${nome(el)} … "${t.slice(-40)}"`)
  }
  // Celular: a página não rola na horizontal e todo botão/link visível tem alvo de toque >= 44x44 px.
  // Exceção (WCAG 2.5.8): link dentro de uma frase. Conta a área ampliada por ::before absoluto (ex.: botão "?").
  if (innerWidth < 768) {
    const de = document.documentElement
    if (de.scrollWidth > de.clientWidth) problemas.push(`rolagem lateral da página: ${de.scrollWidth}px > ${de.clientWidth}px`)
    for (const el of document.body.querySelectorAll('a[href], button, summary, [role="button"], input:not([type="hidden"]), select, textarea')) {
      if (!el.checkVisibility({ visibilityProperty: true }) || el.closest('[inert]')) continue
      const s = getComputedStyle(el)
      let bloco = el.parentElement
      while (bloco && getComputedStyle(bloco).display.startsWith('inline')) bloco = bloco.parentElement
      if (el.tagName === 'A' && s.display === 'inline' && bloco.textContent.trim().length > el.textContent.trim().length + 2) continue
      // Input escondido ou pequeno dentro de <label>: o alvo é o rótulo inteiro.
      const r = (el.tagName === 'INPUT' && el.closest('label') ? el.closest('label') : el).getBoundingClientRect()
      if (r.width <= 1 || r.height <= 1) continue // sr-only (link de pular para o conteúdo)
      const b = getComputedStyle(el, '::before')
      const extra = (lado) => (b.position === 'absolute' && b.content !== 'none' ? Math.max(0, -parseFloat(b[lado]) || 0) : 0)
      const w = r.width + extra('left') + extra('right'), h = r.height + extra('top') + extra('bottom')
      if (w < 43.5 || h < 43.5) problemas.push(`alvo de toque ${Math.round(w)}x${Math.round(h)}px: ${nome(el)}`)
    }
  }
  // Todo controle precisa de nome acessível (texto, aria-label ou rótulo).
  for (const el of document.body.querySelectorAll('a[href], button, summary, input:not([type="hidden"]), select, textarea')) {
    if (!el.checkVisibility({ visibilityProperty: true })) continue
    const rotulo = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.title || el.labels?.length || el.querySelector('img[alt]:not([alt=""])')
    if (!rotulo) problemas.push(`controle sem nome acessível: ${nome(el)}`)
  }
  // Títulos em ordem: um h1 e nenhum salto de nível (h2 -> h4).
  const titulos = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.checkVisibility() || h.classList.contains('sr-only'))
  if (titulos.filter((h) => h.tagName === 'H1').length !== 1) problemas.push(`${titulos.filter((h) => h.tagName === 'H1').length} h1 na página`)
  titulos.forEach((h, i) => { if (i && +h.tagName[1] > +titulos[i - 1].tagName[1] + 1) problemas.push(`salto de título ${titulos[i - 1].tagName} -> ${h.tagName}: ${nome(h)}`) })
  // Faixa fixa no rodapé não pode cobrir texto com a página rolada até o fim.
  window.scrollTo(0, document.documentElement.scrollHeight)
  for (const f of document.body.querySelectorAll('*')) {
    if (getComputedStyle(f).position !== 'fixed' || !f.getClientRects().length) continue
    const r = f.getBoundingClientRect()
    if (r.bottom < innerHeight - 1 || r.height > innerHeight / 3) continue
    for (const el of document.body.querySelectorAll('p, span, a, li, h1, h2, h3, h4, h5, blockquote, button, td')) {
      if (f.contains(el) || el.contains(f) || el.children.length || !el.textContent.trim() || !el.checkVisibility({ visibilityProperty: true }) || getComputedStyle(el).position === 'fixed') continue
      const e = el.getBoundingClientRect()
      if (!e.height || e.bottom <= r.top + 1 || e.top >= r.bottom || e.right <= r.left + 1 || e.left >= r.right - 1) continue
      // Já escondido por um contêiner de rolagem (ex.: menu lateral) não conta como coberto pela faixa.
      let recortado = false
      for (let a = el.parentElement; a && !recortado; a = a.parentElement) if (getComputedStyle(a).overflowY !== 'visible' && a.getBoundingClientRect().bottom <= r.top + 1) recortado = true
      if (!recortado) problemas.push(`coberto pela faixa fixa: ${nome(el)}`)
    }
  }
  return problemas
}

let navegador
for (const channel of ['msedge', 'chrome']) {
  try { navegador = await chromium.launch({ channel }); break } catch { /* tenta o próximo */ }
}
if (!navegador) throw new Error('Nem Edge nem Chrome encontrados (playwright-core usa o navegador instalado).')

const falhas = []
try {
  for (const largura of LARGURAS) {
    const pagina = await navegador.newPage({ viewport: { width: largura, height: largura < 768 ? 844 : 900 }, reducedMotion: 'reduce' })
    for (const [caminho, abrir] of PAGINAS) {
      await pagina.goto(base + caminho, { waitUntil: 'networkidle' })
      if (abrir) await pagina.locator(abrir).first().click()
      await pagina.waitForTimeout(500) // animações de abrir painel e de entrada
      for (const p of await pagina.evaluate(procurar)) falhas.push(`${caminho} @${largura}px · ${p}`)
    }
    await pagina.close()
  }
} finally {
  await navegador.close()
  servidor?.kill()
}

if (falhas.length) {
  console.error(`${falhas.length} corte(s):\n${falhas.join('\n')}`)
  process.exit(1)
}
console.log(`Sem cortes: ${PAGINAS.length} páginas × ${LARGURAS.length} larguras`)
