import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fontes from './src/content/fontes-publicas.json' with { type: 'json' }
import demo from './src/content/demo-rn1137.json' with { type: 'json' }
import { fontesDaHome } from './src/content/citacoes.ts'

// A página inicial só cita trechos da demo: demo.ts recebe o recorte de fontes-publicas.json (~15 kB em vez de ~220 kB).
const recorteDaHome: Plugin = {
  name: 'recorte-fontes-da-home',
  enforce: 'pre',
  resolveId(source, importer) {
    if (source === './fontes-publicas.json' && importer?.replaceAll('\\', '/').endsWith('/src/content/demo.ts')) return '\0fontes-da-home'
  },
  load(id) {
    if (id === '\0fontes-da-home') return `export default ${JSON.stringify(fontesDaHome(fontes, demo))}`
  },
}

export default defineConfig({
  plugins: [recorteDaHome, react(), tailwindcss()],
  // O prerender lê o manifesto para pôr modulepreload do pedaço de cada rota (e apaga dist/.vite depois).
  build: { manifest: true },
})
