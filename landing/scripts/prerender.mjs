import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'
import { pages } from './page-meta.mjs'

const empty = '<div id="root"></div>'
const template = await readFile(resolve('dist/index.html'), 'utf8')
const { render, diaDoBuild, planosDaRota } = await import(pathToFileURL(resolve('dist-ssr/entry-server.js')).href)
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
if (!template.includes(empty)) throw new Error('HTML sem ponto de pré-renderização')
// Pré-carrega a única fonte da página (subconjunto latin, declarado em src/index.css).
const fonte = (await readdir(resolve('dist/assets'))).find((f) => /^inter-tight-latin-wght-normal-.*\.woff2$/.test(f))
if (!fonte) throw new Error('Fonte latin da Inter Tight não encontrada em dist/assets')
const preload = `<link rel="preload" href="/assets/${fonte}" as="font" type="font/woff2" crossorigin />`
// Pedaço JS da rota, o que ele importa e os planos da Home da demo: baixados junto com o index.js, não depois dele.
const manifesto = JSON.parse(await readFile(resolve('dist/.vite/manifest.json'), 'utf8'))
const pedacos = (chave, vistos = new Set()) => {
  const m = manifesto[chave]
  if (!m) throw new Error(`Sem ${chave} no manifesto do Vite`)
  if (!m.isEntry && !vistos.has(m.file)) { vistos.add(m.file); for (const i of m.imports ?? []) pedacos(i, vistos) }
  return vistos
}
// O plano (sem o detalhe) de cada norma: módulo virtual do vite.config.ts, chave "plano:<caminho>/plano-<slug>.json.js".
const pedacoDoPlano = (slug) => Object.keys(manifesto).find((k) => k.startsWith('plano:') && k.endsWith(`/plano-${slug}.json.js`)) ?? `plano-${slug}`
for (const page of pages) {
  // O HTML est?tico n?o conhece ?norma=. S? a Home da demo sempre usa todos os planos.
  const planos = page.path === '/demo/inicio' ? planosDaRota(page.path, '') : []
  const body = render(page.path)
  if (body.length < 1000) throw new Error(`Pré-renderização incompleta: ${page.path}`)
  let html = template.replace(empty, `<div id="root" data-dia="${diaDoBuild}">${body}</div>`)
    .replace(/<title>.*?<\/title>/, `<title>${escape(page.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escape(page.description)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escape(page.title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escape(page.description)}" />`)
    .replace('</head>', `${preload}${[...planos.reduce((v, s) => pedacos(pedacoDoPlano(s), v), pedacos(page.entry))].filter((a) => !template.includes(a)).map((a) => `<link rel="modulepreload" crossorigin href="/${a}" />`).join('')}<link rel="canonical" href="https://athenix-two.vercel.app${page.path}" /><meta property="og:url" content="https://athenix-two.vercel.app${page.path}" /><meta name="twitter:title" content="${escape(page.title)}" /><meta name="twitter:description" content="${escape(page.description)}" /></head>`)
  const file = resolve('dist', page.file)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
  console.log(`Pré-renderizado ${page.path}: ${body.length} caracteres`)
}
await rm(resolve('dist-ssr'), { recursive: true, force: true })
await rm(resolve('dist/.vite'), { recursive: true, force: true })
