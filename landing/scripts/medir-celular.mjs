// Mede as 4 rotas como um celular lento: 390x844, CPU 4x mais lenta e rede "Slow 4G" (~1,6 Mbps, 150 ms RTT), via CDP.
// Uso: npm run medir:celular            (sobe `vite preview` do dist/ — rode `npm run build` antes)
//      npm run medir:celular -- https://athenix-two.vercel.app
// Usa o Edge instalado (playwright-core, channel msedge) e, sem ele, o Chrome. Só faz GET das rotas, sem cache.
import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
import { pages } from './page-meta.mjs'

const PORTA = 4173
let base = process.argv[2]?.replace(/\/$/, '')
let preview
if (!base) {
  base = `http://localhost:${PORTA}`
  preview = spawn(`npx vite preview --port ${PORTA} --strictPort`, { shell: true, stdio: 'ignore' })
  for (let i = 0; ; i++) {
    try { if ((await fetch(base)).ok) break } catch { /* ainda subindo */ }
    if (i > 60) throw new Error('vite preview não respondeu')
    await new Promise((r) => setTimeout(r, 500))
  }
}

async function abrir() {
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel }) } catch { /* tenta o próximo */ }
  }
  throw new Error('Nem Edge nem Chrome encontrados')
}

// Roda na página antes de tudo: guarda LCP, CLS e tarefas longas (TBT aproximado = soma do que passa de 50 ms).
const observar = () => {
  const m = (window.__medidas = { lcp: 0, cls: 0, tbt: 0, longas: 0 })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) m.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) m.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { m.longas += e.duration; m.tbt += Math.max(0, e.duration - 50) } }).observe({ type: 'longtask', buffered: true })
}

const navegador = await abrir()
const linhas = []
try {
  for (const { path } of pages) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8), uploadThroughput: (750e3 / 8) })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    let bytes = 0
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength })
    await page.addInitScript(observar)
    // O vite preview só acha demo/inicio/index.html com a barra final (sem ela devolve o index.html da raiz); a Vercel acha das duas formas.
    const resp = await page.goto(base + path + (preview && path !== '/' ? '/' : ''), { waitUntil: 'load', timeout: 120_000 })
    await page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {})
    await page.waitForTimeout(1500)
    const r = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0]
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0
      return { ttfb: nav.responseStart - nav.startTime, fcp, ...window.__medidas }
    })
    linhas.push({ rota: path, status: resp?.status(), 'TTFB ms': Math.round(r.ttfb), 'FCP ms': Math.round(r.fcp), 'LCP ms': Math.round(r.lcp), CLS: +r.cls.toFixed(3), 'TBT ms': Math.round(r.tbt), 'longas ms': Math.round(r.longas), kB: Math.round(bytes / 1024) })
    await ctx.close()
  }
} finally {
  await navegador.close()
  // shell: true põe o vite num processo filho: no Windows só o taskkill /T derruba a árvore.
  if (preview) process.platform === 'win32' ? spawn('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' }) : preview.kill()
}
console.log(`Celular 390x844 · CPU 4x · Slow 4G (1,6 Mbps, 150 ms) · ${base}`)
console.table(linhas)
