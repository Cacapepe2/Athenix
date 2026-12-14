// Fronteiras do front: site/ (landing) e app/ (demo que vira web app) não se importam;
// shared/, content/ e styles/ não dependem de nenhum dos dois. Mais em docs/ESTRUTURA.md.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SRC = dirname(fileURLToPath(import.meta.url))
const PROIBIDO: Record<string, string[]> = {
  site: ['app'],
  app: ['site'],
  shared: ['site', 'app'],
  content: ['site', 'app'],
  styles: ['site', 'app'],
}

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((n) => {
    const p = join(pasta, n)
    return statSync(p).isDirectory() ? arquivos(p) : /\.(ts|tsx)$/.test(n) ? [p] : []
  })
}

const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+|glob(?:<[^>]*>)?\(\s*)['"](\.\.?\/[^'"]+)['"]/g

test('site/, app/, shared/ e content/ respeitam as fronteiras', () => {
  const erros: string[] = []
  for (const [origem, alvos] of Object.entries(PROIBIDO)) {
    for (const arq of arquivos(join(SRC, origem))) {
      for (const m of readFileSync(arq, 'utf-8').matchAll(IMPORT)) {
        const destino = relative(SRC, resolve(dirname(arq), m[1])).split(sep)[0]
        if (alvos.includes(destino)) erros.push(`${relative(SRC, arq)} importa ${m[1]}`)
      }
    }
  }
  assert.deepEqual(erros, [])
})
