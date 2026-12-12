import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fontes from './src/content/fontes-publicas.json' with { type: 'json' }
import demo from './src/content/demo-rn1137.json' with { type: 'json' }
import { fontesDaHome } from './src/content/citacoes.ts'

const de = (importer: string | undefined, arquivo: string) => !!importer?.replaceAll('\\', '/').endsWith(arquivo)

// A página inicial só cita trechos da demo: demo.ts recebe o recorte de fontes-publicas.json (~15 kB em vez de ~220 kB).
const recorteDaHome: Plugin = {
  name: 'recorte-fontes-da-home',
  enforce: 'pre',
  resolveId(source, importer) {
    if (source === './fontes-publicas.json' && de(importer, '/src/content/demo.ts')) return '\0fontes-da-home'
  },
  load(id) {
    if (id === '\0fontes-da-home') return `export default ${JSON.stringify(fontesDaHome(fontes, demo))}`
  },
}

// Os planos que src/content/carregar-planos.ts baixa no navegador, em dois pedaços por norma: o plano, com as
// citações de fontes-publicas.json dos documentos que ele cita (sha256 no próprio JSON), e o detalhe (?detalhe:
// rascunhos à ANEEL e trechos da comparação histórica), que só aparece ao abrir um dever ou no relatório.
// No cliente, fontes.ts lê as citações que chegaram com os planos. O build (SSR) e os testes leem os JSON inteiros.
const planosEmPedacos: Plugin = {
  name: 'planos-em-pedacos',
  enforce: 'pre',
  async resolveId(source, importer) {
    if (source === './fontes-publicas.json' && de(importer, '/src/content/fontes.ts') && this.environment.config.consumer === 'client') return '\0fontes-dos-planos'
    if (!de(importer, '/src/content/carregar-planos.ts') || !/plano-[^/]+\.json(\?detalhe)?$/.test(source)) return
    const r = await this.resolve(source.replace('?detalhe', ''), importer, { skipSelf: true })
    return r && `\0plano:${r.id}${source.endsWith('?detalhe') ? '.detalhe' : ''}.js` // .js: senão o plugin de JSON do Vite tenta ler o código
  },
  load(id) {
    if (id === '\0fontes-dos-planos') return `import { citacoes } from '/src/content/planos-dados.ts'; export default { citacoes }`
    const m = /^\0plano:(.*?)(\.detalhe)?\.js$/.exec(id)
    if (!m) return
    this.addWatchFile(m[1])
    const texto = readFileSync(m[1], 'utf8')
    const { rascunhos_aneel, comparacao_anterior, ...plano } = JSON.parse(texto)
    if (m[2]) return `export default ${JSON.stringify({ rascunhos_aneel, ...(comparacao_anterior && { comparacao_anterior }) })}`
    const { itens: _itens, ...comparacao } = comparacao_anterior ?? {}
    const citacoes = Object.fromEntries(Object.entries(fontes.citacoes).filter(([sha]) => texto.includes(sha)))
    return `export default ${JSON.stringify({ ...plano, rascunhos_aneel: [], ...(comparacao_anterior && { comparacao_anterior: comparacao }), detalhe_a_carregar: true, citacoes_das_fontes: citacoes })}`
  },
}

export default defineConfig({
  plugins: [recorteDaHome, planosEmPedacos, react(), tailwindcss()],
  // O prerender lê o manifesto para pôr modulepreload do pedaço de cada rota (e apaga dist/.vite depois).
  build: { manifest: true },
})
