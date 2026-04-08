export const METHODOLOGY_PHASES = [
  {
    id: 'as-is',
    number: '01',
    title: 'Diagnostico AS-IS',
    description: 'Mapeie o processo ponta a ponta antes de propor automacao.',
    route: '/processos',
    outputs: ['Fluxo atual validado', 'Inventario de processos', 'Tempos de ciclo e espera'],
  },
  {
    id: 'voice',
    number: '02',
    title: 'Escuta ativa',
    description: 'Capte a dor de quem executa, consome e aprova os processos.',
    route: '/entrevistas',
    outputs: ['Evidencias qualitativas', 'CSAT interno', 'Demandas nao atendidas'],
  },
  {
    id: 'kpis',
    number: '03',
    title: 'KPIs e fatores criticos',
    description: 'Transforme dor operacional em indicadores de sucesso mensuraveis.',
    route: '/',
    outputs: ['Baseline de performance', 'Metas alvo', 'Fatores de sucesso do piloto'],
  },
  {
    id: 'prioritization',
    number: '04',
    title: 'Priorizacao ponderada',
    description: 'Pese impacto, frequencia, risco, viabilidade e esforco para decidir.',
    route: '/priorizacao',
    outputs: ['Ranking objetivo', 'Quick wins', 'Backlog qualificado'],
  },
  {
    id: 'roadmap',
    number: '05',
    title: 'Roadmap executivo',
    description: 'Conecte o diagnostico ao pipeline de implantacao em horizontes claros.',
    route: '/roadmap',
    outputs: ['Pipeline em 3 horizontes', 'Patrocinios', 'Rituais de governanca'],
  },
]

export const KPI_LIBRARY = [
  {
    title: 'Lead time total',
    formula: 'Data de solicitacao ate entrega final',
    why: 'Mostra a experiencia completa do cliente e evidencia filas escondidas.',
  },
  {
    title: 'Tempo de toque manual',
    formula: 'Horas efetivas gastas na preparacao',
    why: 'Ajuda a medir potencial de automacao e eficiencia operacional.',
  },
  {
    title: 'Retrabalho',
    formula: '% de entregas refeitas, corrigidas ou reenviadas',
    why: 'Aponta desperdicio e fragilidade no controle de qualidade.',
  },
  {
    title: 'Entrega no prazo',
    formula: '% de entregas dentro do SLA acordado',
    why: 'Conecta a operacao com confiabilidade percebida pela lideranca.',
  },
  {
    title: 'Satisfacao do cliente interno',
    formula: 'Media de CSAT, clareza, utilidade e completude',
    why: 'Mostra se o processo realmente gera valor e nao so volume de trabalho.',
  },
  {
    title: 'Taxa de automacao',
    formula: '% do fluxo executado sem intervencao manual',
    why: 'Permite acompanhar maturidade e capturar ganhos ao longo do piloto.',
  },
]

export const SUCCESS_FACTORS = [
  'Sponsor ativo da lideranca com metas claras do piloto.',
  'Definicao de dono do processo e donos dos dados.',
  'Ritual quinzenal para revisar indicadores, riscos e decisoes.',
  'Backlog com criterios de priorizacao conhecidos por todos.',
  'Padrao unico para medir tempo, erro, satisfacao e ganho capturado.',
]

export const INTERVIEW_GUIDE = [
  'O que mais atrasa a entrega hoje?',
  'Qual etapa gera mais retrabalho ou correcao?',
  'Que informacao o cliente interno mais cobra?',
  'Onde existe digitacao, copia e cola ou consolidacao manual?',
  'Se uma automacao entrasse no ar em 30 dias, onde ela geraria mais valor?',
]

export const PRIORITIZATION_CRITERIA = [
  {
    key: 'frequencia',
    label: 'Frequencia',
    description: 'Quantas vezes o problema aparece e quantas pessoas ele afeta.',
  },
  {
    key: 'impacto',
    label: 'Impacto',
    description: 'Quanto o problema afeta decisao, prazo, qualidade ou satisfacao.',
  },
  {
    key: 'viabilidade',
    label: 'Viabilidade',
    description: 'Disponibilidade de dados, tecnologia e autonomia para automatizar.',
  },
  {
    key: 'esforco',
    label: 'Esforco invertido',
    description: 'Quanto mais alto, mais simples e rapido implementar.',
  },
  {
    key: 'risco',
    label: 'Risco de manter',
    description: 'Consequencia de nao agir: atraso, erro, custo ou desgaste.',
  },
]

export const ROADMAP_GOVERNANCE = [
  'Comite quinzenal do piloto com dono do processo, negocio e TI.',
  'Decisoes baseadas em ganho capturado, risco e prontidao de dados.',
  'Quick wins limitados a 90 dias e iniciativas estruturantes protegidas no horizonte 2.',
  'Plano de adocao com treinamento, indicadores e comunicacao para a equipe.',
]