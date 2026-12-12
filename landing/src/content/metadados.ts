export function paginaDaNorma(path: string, slug: string, rotulo: string) {
  const executivo = path === '/demo/executivo'
  const url = path + (slug === 'rn1137' ? '' : '?norma=' + slug)
  return {
    url,
    title: `${executivo ? 'Visão executiva' : 'Plano de ação'} da ${rotulo} — Athenix`,
    description: executivo
      ? `Visão executiva da ${rotulo} para distribuidoras de energia. Prazos, prioridades e estimativas ilustrativas por infração, com fontes. Em validação.`
      : `Plano de ação da ${rotulo} para distribuidoras de energia. Obrigações, prazos, responsáveis e evidências ligados ao texto oficial da ANEEL. Em validação.`,
  }
}
