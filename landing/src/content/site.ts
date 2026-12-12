// Todos os textos do site. Edite aqui sem tocar nos componentes.
// Referência: docs/POSICIONAMENTO.md. Regra: nada de clientes, métricas, depoimentos ou resultados que não
// existam; o que ainda está em validação é dito como tal.

export const contact = {
  // `npm run build` falha se voltar a ser um e-mail de exemplo (scripts/check-contact.mjs).
  email: 'contato.athenix@gmail.com',
  subject: 'Conversa sobre piloto — Athenix',
}

export const nav = {
  tagline: 'Inteligência regulatória',
  links: [
    { href: '#como-funciona', label: 'Como funciona' },
    { href: '#desafio', label: 'O desafio' },
    { href: '#da-norma-a-acao', label: 'Na prática' },
    { href: '#demonstracao', label: 'Demonstração' },
    { href: '#abordagem', label: 'Abordagem' },
    { href: '#para-quem', label: 'Para quem' },
  ],
  cta: { href: '#contato', label: 'Conversar com o time' },
}

export const hero = {
  eyebrow: 'Plano de ação regulatório para distribuidoras de energia',
  titleLines: ['Da norma da ANEEL', 'ao plano de ação', 'da sua distribuidora.'],
  // O que faz, numa frase (texto direto para quem lê e para buscadores).
  subtitle:
    'Lê uma norma da ANEEL e devolve o plano de ação: o que a distribuidora deve fazer, qual área, até quando e quanto pode custar não fazer, com o trecho exato da norma.',
  audience: 'Para distribuidoras de energia: equipes de Regulação e Compliance.',
  primary: { href: '/demo/executivo', label: 'Ver demonstração' },
  secondary: { href: '/demo', label: 'Abrir o plano completo' },
  status: 'Iniciativa em validação · MVP em desenvolvimento',
  // Números do README (seção Qualidade): 15,5 s medidos na RN 1.137; 608 testes do motor + 127 do site.
  proof: [
    '147 obrigações da RN 1.137 em menos de 20 s (15,5 s medidos)',
    '536 de 536 citações conferidas no arquivo oficial',
    'Mais de 700 testes automáticos',
  ],
}

// Logo depois do topo: como funciona, por que não é só um chat de IA e quem já ouvimos.
export const business = {
  eyebrow: 'Como funciona',
  title: 'Da norma ao plano, em 3 passos.',
  intro: 'Do arquivo oficial às tarefas de cada área, sem perder a ligação com o texto da norma.',
  steps: [
    {
      title: 'A norma oficial entra',
      text: 'O PDF ou a página oficial da ANEEL ou do Diário Oficial, guardado sem alteração e com a origem registrada.',
    },
    {
      title: 'Saem os deveres, com prazo, área e trecho',
      text: 'Cada dever da distribuidora vem com o prazo, a área responsável e o trecho exato da norma que o sustenta.',
    },
    {
      title: 'Vira plano e tarefas por área',
      text: 'O que vence primeiro, quanto pode custar não fazer pela tabela de multas da ANEEL (REN 846) e o que guardar como prova, com tarefas por área.',
    },
  ],
  whyTitle: 'Por que não é só jogar no ChatGPT',
  why: [
    { title: 'Mesma resposta sempre', text: 'Regras determinísticas fazem a leitura, os prazos e o cálculo: a mesma norma dá o mesmo plano.' },
    { title: 'Citação conferida', text: 'Cada trecho citado é conferido no texto do arquivo oficial da norma.' },
    { title: 'IA sempre marcada', text: 'Onde a regra não alcança, a sugestão da IA aparece identificada e aguarda revisão humana.' },
  ],
  proofTitle: 'Quem já ouvimos',
  proof: 'Ouvimos 9 profissionais do setor elétrico e entrevistamos gestores de regulação.',
  quote: 'Acompanhar as normas é fácil. O difícil é implementar na rotina gerencial da empresa.',
  quoteBy: 'gestor de regulação de uma grande distribuidora',
  note: 'Iniciativa em validação: ainda sem piloto pago nem revisão jurídica humana. Não constitui parecer jurídico.',
}

export const challenge = {
  eyebrow: 'O desafio',
  title: 'A regulação não chega em linguagem de custo nem de prioridade.',
  body: 'Resoluções, despachos e procedimentos são publicados em ritmos e canais diferentes. Cada mudança precisa ser lida, convertida em obrigações e, então, avaliada: quanto pode custar, até quando e o que fazer primeiro. É um trabalho especializado, em grande parte manual e difícil de rastrear.',
  sources: [
    'Diário Oficial da União',
    'Resoluções normativas',
    'Despachos',
    'Consultas públicas',
    'Procedimentos de Rede',
    'Ofícios circulares',
    'Notas técnicas',
    'Audiências públicas',
  ],
  flowLabel: 'Um fluxo organizado',
  points: [
    {
      title: 'Volume e dispersão',
      text: 'Fontes diferentes, formatos diferentes e atualizações frequentes, sem um ponto único de acompanhamento.',
    },
    {
      title: 'Impacto difícil de estimar',
      text: 'Transformar texto normativo em obrigação e em faixa de multa exige conhecer a régua da ANEEL e o teto legal.',
    },
    {
      title: 'Pouca rastreabilidade',
      text: 'Planilhas e e-mails raramente preservam a ligação entre a estimativa e o trecho da norma que a originou.',
    },
  ],
  need: {
    label: 'A necessidade',
    text: 'Saber o que cada mudança pode custar e o que priorizar, com informação rastreável que apoie decisões.',
  },
}

export const story = {
  eyebrow: 'Da norma à ação',
  title: 'Cinco movimentos entre a norma e a decisão.',
  intro:
    'Trechos reais da RN ANEEL 1.137/2025 mostram o caminho. Os valores de impacto usam um perfil ilustrativo de empresa.',
  steps: [
    {
      title: 'Norma carregada',
      text: 'O documento oficial é carregado e preservado sem alteração, com hash e origem registrados. A captura automática de publicações ainda não faz parte do produto.',
    },
    {
      title: 'Alertas da própria norma',
      text: 'Regras apontam o que pede atenção: alterações na régua de multa e inconsistências do texto, como a mesma norma citada com datas diferentes.',
    },
    {
      title: 'Obrigações identificadas',
      text: 'Cada obrigação candidata nasce ligada ao trecho exato que a fundamenta. Sem trecho, não há obrigação.',
    },
    {
      title: 'Prazos',
      text: 'Prazos são calculados a partir do texto e marcados como provisórios. Quando a norma não fixa a data, ela não é inventada.',
    },
    {
      title: 'Impacto e prioridade',
      text: 'Faixa de impacto em reais por obrigação, com premissas, confiança e fonte (tabela de multas da ANEEL, REN 846, e Lei 9.427), e a ordem do que fazer primeiro.',
    },
  ],
}

export const approach = {
  eyebrow: 'Nossa abordagem',
  title: 'Quatro pilares. Um foco: impacto e prioridade.',
  description:
    'O MVP concentra-se em estimar riscos e impactos de normas da ANEEL e priorizar o que fazer. Monitoramento e interpretação são a base que garante a fonte de cada número. Gestão da conformidade é direção futura, não funcionalidade disponível.',
  scopeLabels: {
    base: 'Base · em desenvolvimento',
    foco: 'Foco do MVP',
    futuro: 'Visão de produto · etapa futura',
  },
  pillars: [
    {
      title: 'Monitoramento regulatório',
      text: 'Insumo da análise: documentos oficiais carregados e preservados com origem verificável. Sem captura automática de fontes por enquanto.',
      scope: 'base',
    },
    {
      title: 'Interpretação e obrigações',
      text: 'Obrigações candidatas, cada uma ancorada ao trecho de origem, com alertas de inconsistência da própria norma.',
      scope: 'base',
    },
    {
      title: 'Riscos e impactos',
      text: 'Faixa de impacto em reais e prazo por obrigação, com premissas, confiança e fonte, para priorizar o que fazer primeiro.',
      scope: 'foco',
    },
    {
      title: 'Gestão da conformidade',
      text: 'Responsáveis, evidências e fluxo de cumprimento em um só lugar.',
      scope: 'futuro',
    },
  ] as const,
  principlesTitle: 'O que não negociamos',
  principles: [
    'Texto normativo e interpretação sempre separados.',
    'Todo número aponta para premissa, confiança e fonte.',
    'Nenhuma conclusão regulatória sem revisão humana.',
  ],
}

export const audience = {
  eyebrow: 'Para quem construímos',
  title: 'Para quem responde pela regulação dentro da empresa.',
  description:
    'Começamos pelo setor elétrico brasileiro, em distribuidoras e transmissoras, onde a densidade normativa é alta e o custo de um descuido também. Quem usa: Assuntos Regulatórios. Quem decide: gerência ou diretoria de Regulação, Compliance ou Riscos.',
  roles: [
    { title: 'Assuntos Regulatórios', text: 'Ver o que muda, quanto pode custar e o que fazer primeiro.' },
    { title: 'Gerência de Regulação', text: 'Decidir prioridades com faixa de impacto, premissas e fonte.' },
    { title: 'Compliance', text: 'Saber o que precisa ser cumprido e até quando.' },
    { title: 'Jurídico', text: 'Conferir a fundamentação com acesso direto ao texto da norma.' },
    { title: 'Gestão de Riscos', text: 'Comparar a exposição entre obrigações com premissas explícitas.' },
  ],
  sectorsTitle: 'Potenciais clientes',
  sectors: [
    {
      title: 'Energia elétrica',
      text: 'Distribuidoras e transmissoras de energia no Brasil.',
      tag: 'Foco inicial',
      now: true,
    },
    {
      title: 'Telecomunicações',
      text: 'Operadoras sujeitas a regulação setorial intensa.',
      tag: 'Possibilidade futura',
      now: false,
    },
    {
      title: 'Petróleo e gás',
      text: 'Ambiente com múltiplos órgãos e normas técnicas.',
      tag: 'Possibilidade futura',
      now: false,
    },
    {
      title: 'Outros setores regulados',
      text: 'Expansão condicionada à validação de mercado.',
      tag: 'Visão de longo prazo',
      now: false,
    },
  ],
}

export const stakes = {
  eyebrow: 'Por que importa',
  title: 'Um detalhe não percebido hoje pode virar um problema caro amanhã.',
  chain: ['Mudança não identificada', 'Obrigação não cumprida', 'Não conformidade', 'Consequências'],
  consequences: [
    { title: 'Penalidades', text: 'Multas previstas na regulamentação da ANEEL, limitadas pelo teto legal.' },
    { title: 'Retrabalho', text: 'Correções às pressas e revisão de processos já executados.' },
    { title: 'Atrasos', text: 'Projetos e operações impactados por adequações tardias.' },
    { title: 'Impactos financeiros', text: 'Custos não planejados e efeitos sobre a reputação.' },
  ],
  note: 'Por isso cada estimativa da Athenix mostra premissas, confiança e o trecho da fonte: ela precisa poder ser conferida.',
}

export const opportunity = {
  eyebrow: 'Oportunidade',
  title: 'Regulação é contínua. A necessidade de entendê-la também.',
  paragraphs: [
    'Empresas reguladas convivem com mudanças normativas permanentes, o que favorece uma plataforma B2B de uso recorrente.',
    'Equipes regulatórias precisam de respostas que possam conferir: cada número ligado à norma, com premissas explícitas e revisão humana.',
    'A estratégia é começar por um segmento específico, aprofundar o conhecimento do domínio e expandir conforme a validação de mercado.',
  ],
  hypothesis:
    'Hipóteses de negócio em validação, não resultados comprovados: disposição a pagar (sem piloto pago até agora), confiabilidade das estimativas e qual segmento entra primeiro.',
  rings: [
    { label: 'Distribuição e transmissão', tag: 'Ponto de partida' },
    { label: 'Telecom, petróleo e gás', tag: 'Possibilidade futura' },
    { label: 'Outros setores regulados', tag: 'Visão de longo prazo' },
  ],
}

export const closing = {
  eyebrow: 'Contato',
  title: 'Vamos entender juntos a sua rotina regulatória.',
  text: 'Estamos conversando com profissionais do setor elétrico para validar o problema e desenhar um piloto exploratório. Se esse tema faz parte do seu dia a dia, queremos ouvir você.',
  primary: 'Conversar sobre um piloto',
  secondary: { href: '#demonstracao', label: 'Rever a demonstração' },
  footer: {
    rights: 'Athenix · Iniciativa em fase de validação',
    disclaimer:
      'A demonstração usa trechos reais de norma da ANEEL e um perfil ilustrativo de empresa; os valores são estimativa ilustrativa. A Athenix não presta consultoria jurídica e não substitui a análise de profissionais habilitados.',
  },
}
