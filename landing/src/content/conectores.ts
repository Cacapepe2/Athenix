// Conexões da empresa SIMULADAS para a fase 0 do agente (/demo/tarefas). Cada ferramenta tem o formato de uma
// ferramenta MCP (servidor, nome, se escreve), para a fase 1 trocar o simulado pelos servidores da Microsoft
// (SharePoint e Power BI) sem mudar o agente. Empresa, documentos e números são fictícios.
// Lógica pura, testada em agente.test.ts.

export type Servidor = 'Athenix' | 'SharePoint' | 'Power BI' | 'Quadro'
export interface Ferramenta { nome: string; servidor: Servidor; escreve: boolean; descricao: string }
export interface Documento { titulo: string; biblioteca: string; area: string; modificado: string }

export const FERRAMENTAS: Record<string, Ferramenta> = {
  'athenix.ler_obrigacao': { nome: 'athenix.ler_obrigacao', servidor: 'Athenix', escreve: false, descricao: 'Lê o dever, o trecho literal, o prazo e a prova pedida' },
  'sharepoint.buscar_documentos': { nome: 'sharepoint.buscar_documentos', servidor: 'SharePoint', escreve: false, descricao: 'Busca documentos no site da área' },
  'sharepoint.ler_lista': { nome: 'sharepoint.ler_lista', servidor: 'SharePoint', escreve: false, descricao: 'Lê itens de uma lista' },
  'sharepoint.ler_documento': { nome: 'sharepoint.ler_documento', servidor: 'SharePoint', escreve: false, descricao: 'Abre um documento para conferir' },
  'sharepoint.criar_rascunho': { nome: 'sharepoint.criar_rascunho', servidor: 'SharePoint', escreve: true, descricao: 'Cria um rascunho na biblioteca de evidências' },
  'sharepoint.atualizar_item_lista': { nome: 'sharepoint.atualizar_item_lista', servidor: 'SharePoint', escreve: true, descricao: 'Atualiza a lista de acompanhamento' },
  'powerbi.consultar': { nome: 'powerbi.consultar', servidor: 'Power BI', escreve: false, descricao: 'Consulta uma medida do modelo semântico' },
  'quadro.mover': { nome: 'quadro.mover', servidor: 'Quadro', escreve: true, descricao: 'Move o card no quadro de tarefas' },
}

// Biblioteca fictícia da "Distribuidora Exemplo". 'Geral' aparece para qualquer área.
const DOCUMENTOS: Documento[] = [
  { titulo: 'Plano de manejo vegetal v3 (aprovado)', biblioteca: 'Meio Ambiente', area: 'Meio Ambiente/Arborização', modificado: '2025-08-14' },
  { titulo: 'Plano de manejo vegetal v4 (rascunho)', biblioteca: 'Meio Ambiente', area: 'Meio Ambiente/Arborização', modificado: '2026-10-02' },
  { titulo: 'Cronograma de poda e supressão vegetal 2026', biblioteca: 'Meio Ambiente', area: 'Meio Ambiente/Arborização', modificado: '2026-03-20' },
  { titulo: 'Plano de contingência para eventos climáticos 2026', biblioteca: 'Operação', area: 'Operação/Manutenção', modificado: '2026-05-11' },
  { titulo: 'Escala de equipes de emergência e mobilização', biblioteca: 'Operação', area: 'Operação/Manutenção', modificado: '2026-11-30' },
  { titulo: 'Procedimento de restabelecimento após interrupções', biblioteca: 'Operação', area: 'Operação/Manutenção', modificado: '2025-12-01' },
  { titulo: 'Especificação do sistema de registro de ocorrências', biblioteca: 'TI', area: 'TI/Sistemas', modificado: '2026-02-17' },
  { titulo: 'Dicionário de dados enviados à ANEEL', biblioteca: 'TI', area: 'TI/Sistemas', modificado: '2026-07-08' },
  { titulo: 'Controle de versões e responsáveis dos sistemas', biblioteca: 'TI', area: 'TI/Sistemas', modificado: '2026-09-25' },
  { titulo: 'Roteiro de comunicação com consumidores em eventos climáticos', biblioteca: 'Atendimento', area: 'Comunicação/Atendimento', modificado: '2026-04-03' },
  { titulo: 'Modelo de aviso de interrupção programada', biblioteca: 'Atendimento', area: 'Comunicação/Atendimento', modificado: '2025-11-19' },
  { titulo: 'Relatório mensal de atendimento telefônico', biblioteca: 'Atendimento', area: 'Comunicação/Atendimento', modificado: '2026-11-05' },
  { titulo: 'Parecer sobre prazos de normas da ANEEL', biblioteca: 'Jurídico', area: 'Jurídico', modificado: '2026-06-12' },
  { titulo: 'Relatório de conformidade regulatória 2026', biblioteca: 'Regulatório', area: 'Regulatório', modificado: '2026-10-28' },
  { titulo: 'Plano de ação regulatório do semestre', biblioteca: 'Regulatório', area: 'Regulatório', modificado: '2026-07-01' },
  { titulo: 'Política de publicação de documentos no site', biblioteca: 'Geral', area: 'Geral', modificado: '2025-09-09' },
]

const PROTOCOLOS = [{ assunto: 'Envio do relatório de conformidade', numero: '48500.000123/2026-01 (fictício)' }]

const MEDIDAS: { palavras: string[]; medida: string; valor: string }[] = [
  { palavras: ['restabelecimento', 'interrupcao', 'interrupcoes', 'religamento'], medida: 'Tempo médio de restabelecimento (últimos 12 meses)', valor: '7,4 h' },
  { palavras: ['equipes', 'equipe', 'mobilizacao', 'emergencia'], medida: 'Equipes de campo disponíveis por turno', valor: '38' },
  { palavras: ['atendimento', 'chamadas', 'telefonico', 'consumidores', 'reclamacoes'], medida: 'Chamadas atendidas em até 60 s', valor: '82%' },
  { palavras: ['indicadores', 'indicador', 'continuidade'], medida: 'DEC acumulado no ano', valor: '9,1 h' },
]

const PARADAS = new Set(['para', 'com', 'pela', 'pelo', 'pelas', 'pelos', 'sobre', 'entre', 'aos', 'das', 'dos', 'nas', 'nos', 'que', 'uma', 'seu', 'sua', 'seus', 'suas', 'deve', 'devem', 'ser', 'cada', 'data', 'versao', 'aprovacao', 'aprovada', 'responsavel'])
/** Palavras de busca: minúsculas, sem acento, com 4 letras ou mais, sem as palavras vazias. */
export function palavras(texto: string): Set<string> {
  const t = texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/)
  return new Set(t.filter((p) => p.length >= 4 && !PARADAS.has(p)))
}

/** Documentos da área (e os gerais) que dividem ao menos duas palavras com a consulta; os 3 mais parecidos. */
export function buscarDocumentos(consulta: string, area: string): Documento[] {
  const q = palavras(consulta)
  return DOCUMENTOS.filter((d) => d.area === area || d.area === 'Geral')
    .map((d) => ({ d, n: [...palavras(d.titulo)].filter((p) => q.has(p)).length }))
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n || a.d.titulo.localeCompare(b.d.titulo))
    .slice(0, 3)
    .map((x) => x.d)
}

/** Primeira medida do Power BI ligada à consulta; null se nenhuma tem a ver. */
export function consultarMedida(consulta: string): { medida: string; valor: string } | null {
  const q = palavras(consulta)
  const m = MEDIDAS.find((x) => x.palavras.some((p) => q.has(p)))
  return m ? { medida: m.medida, valor: m.valor } : null
}

/** Protocolos já registrados na lista do SharePoint cujo assunto lembra a consulta. */
export function buscarProtocolos(consulta: string): typeof PROTOCOLOS {
  const q = palavras(consulta)
  return PROTOCOLOS.filter((p) => [...palavras(p.assunto)].filter((x) => q.has(x)).length >= 2)
}
