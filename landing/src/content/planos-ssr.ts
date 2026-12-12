// Só no build (entry-server.tsx): a pré-renderização usa todos os plano-*.json, já na importação.
import { registrar, slugDoArquivo } from './planos-dados.ts'

for (const [arquivo, dados] of Object.entries(import.meta.glob('./plano-*.json', { eager: true, import: 'default' }))) registrar(slugDoArquivo(arquivo), dados)
