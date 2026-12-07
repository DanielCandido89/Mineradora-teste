// Textos institucionais do site (fáceis de editar sem mexer nos componentes)
import { EMPRESA } from '@serra-alta/shared'

export { EMPRESA }

// Data do último acidente grave (com afastamento). O contador de dias é calculado a partir dela.
export const ULTIMO_ACIDENTE_GRAVE = '2023-08-22'

export const diasSemAcidentes = () => {
  const [a, m, d] = ULTIMO_ACIDENTE_GRAVE.split('-').map(Number)
  return Math.floor((Date.now() - new Date(a, m - 1, d).getTime()) / 86_400_000)
}

export const NUMEROS = {
  anos: new Date().getFullYear() - EMPRESA.fundacao,
  colaboradores: 1450,
}

export const PRODUTOS = [
  {
    simbolo: 'Fe',
    nome: 'Minério de ferro',
    resumo: 'Nossa principal linha. Sinter feed e granulado com teor médio acima de 62%, para usinas siderúrgicas no Brasil e no exterior.',
    detalhes: ['Lavra a céu aberto em duas minas', 'Beneficiamento a úmido com reuso de água', 'Escoamento por ferrovia até o porto'],
  },
  {
    simbolo: 'Cu',
    nome: 'Cobre',
    resumo: 'Concentrado de cobre obtido por flotação, destinado às indústrias de energia, construção e eletrônicos.',
    detalhes: ['Complexo no sudeste do Pará', 'Concentrado com cerca de 30% de Cu', 'Contratos de longo prazo'],
  },
  {
    simbolo: 'Au',
    nome: 'Ouro',
    resumo: 'Mina subterrânea com processos rastreáveis do subsolo ao lingote e certificação de origem.',
    detalhes: ['Lavra subterrânea mecanizada', 'Rastreabilidade de origem', 'Tratamento de efluentes em circuito fechado'],
  },
]

export const ETAPAS = [
  { titulo: 'Pesquisa geológica', texto: 'Sondagens e modelagem 3D do corpo mineral definem onde e como lavrar com menor impacto.' },
  { titulo: 'Lavra', texto: 'Perfuração, desmonte controlado e carregamento com frota monitorada em tempo real.' },
  { titulo: 'Beneficiamento', texto: 'Britagem, peneiramento e concentração elevam o teor do minério para a especificação do cliente.' },
  { titulo: 'Logística', texto: 'Ferrovia, rodovia e terminal portuário levam o produto até siderúrgicas e indústrias.' },
]

export const HISTORIA = [
  { ano: 1998, texto: 'Fundação em Itaúna/MG e início da lavra na Mina Serra Alta.' },
  { ano: 2006, texto: 'Aquisição da Mina Pico do Corvo, em Congonhas, dobrando a produção de ferro.' },
  { ano: 2010, texto: 'Lançamento do programa de recuperação ambiental: meta de 2 milhões de mudas.' },
  { ano: 2013, texto: 'Entrada no cobre com o Complexo Rio Vermelho, no Pará.' },
  { ano: 2016, texto: 'Início da operação subterrânea de ouro na Mina Veio Dourado.' },
  { ano: 2021, texto: '100% do rejeito passa a ser filtrado e empilhado a seco — sem novas barragens.' },
  { ano: 2025, texto: 'Centro de operações integrado monitora as quatro unidades em tempo real.' },
]

export const VALORES = [
  { titulo: 'Segurança em primeiro lugar', texto: 'Nenhuma meta de produção vale mais do que a vida. Qualquer pessoa pode parar uma atividade insegura.' },
  { titulo: 'Ética e transparência', texto: 'Relações claras com comunidades, clientes, fornecedores e órgãos públicos.' },
  { titulo: 'Respeito ao território', texto: 'Mineração é temporária; o território é permanente. Planejamos o fechamento desde a abertura.' },
  { titulo: 'Gente que faz', texto: 'Valorizamos quem está na operação, com formação técnica e oportunidades de crescimento.' },
]

export const LIDERANCA = [
  { nome: 'Helena Vasconcelos', cargo: 'Diretora-presidente' },
  { nome: 'Ricardo Amaral', cargo: 'Diretor de Operações' },
  { nome: 'Sônia Batista', cargo: 'Diretora de Sustentabilidade' },
  { nome: 'Fernando Quintela', cargo: 'Diretor Financeiro' },
]

export const INDICADORES_ESG = [
  { valor: '85%', rotulo: 'da água reutilizada', texto: 'Circuito fechado nas plantas de beneficiamento reduz a captação em rios.' },
  { valor: '2 mi', rotulo: 'de mudas plantadas', texto: 'Espécies nativas da Mata Atlântica e do Cerrado em áreas de recuperação desde 2010.' },
  { valor: '100%', rotulo: 'rejeito a seco', texto: 'Desde 2021 o rejeito é filtrado e empilhado, eliminando a necessidade de novas barragens.' },
  { valor: diasSemAcidentes().toLocaleString('pt-BR'), rotulo: 'dias sem acidentes graves', texto: 'Cultura de segurança com DDS diário, gestão de riscos e direito de recusa.' },
]

export const COMPROMISSOS = [
  { titulo: 'Água', texto: 'Monitoramento contínuo de 46 pontos de qualidade da água nas bacias onde operamos, com dados enviados aos órgãos ambientais.' },
  { titulo: 'Clima', texto: 'Meta de reduzir em 40% as emissões por tonelada até 2030, com caminhões a gás natural e energia renovável contratada.' },
  { titulo: 'Comunidades', texto: 'Comitês de diálogo trimestrais em cada município e prioridade de contratação de mão de obra local.' },
  { titulo: 'Biodiversidade', texto: 'Viveiro próprio com capacidade para 300 mil mudas/ano e corredores ecológicos entre fragmentos de mata.' },
]

export const BENEFICIOS = [
  'Plano de saúde e odontológico extensivo à família',
  'Participação nos lucros e resultados',
  'Previdência privada com contrapartida',
  'Transporte fretado e refeitório nas unidades',
  'Bolsas para cursos técnicos e graduação',
  'Programa de saúde mental e ginástica laboral',
]

export const MINERIO_NOME = { ferro: 'Minério de ferro', cobre: 'Cobre', ouro: 'Ouro' }

/* ------------------------------------------------------------------ */
/* Segurança do trabalho                                               */
/* ------------------------------------------------------------------ */

// Regras inegociáveis: quem descumpre para a atividade, sem exceção de cargo
export const REGRAS_DE_OURO = [
  { titulo: 'Bloqueio e etiquetagem', texto: 'Nenhuma intervenção em equipamento sem bloquear todas as fontes de energia com cadeado e etiqueta pessoal.' },
  { titulo: 'Trabalho em altura', texto: 'Acima de 2 metros, sempre com cinto paraquedista ancorado, permissão de trabalho e equipe treinada (NR-35).' },
  { titulo: 'Espaço confinado', texto: 'Entrada só com medição de gases, vigia do lado de fora e plano de resgate pronto (NR-33).' },
  { titulo: 'Interação homem-máquina', texto: 'Pedestre nunca entra no raio de ação de caminhões e escavadeiras sem contato por rádio e sinal do operador.' },
  { titulo: 'Desmonte com explosivos', texto: 'Área isolada, sirene, contagem regressiva e checagem de todos os acessos antes de cada detonação.' },
  { titulo: 'Álcool e drogas', texto: 'Tolerância zero. Testes aleatórios diários em todas as unidades, inclusive para a liderança.' },
]

export const EPIS = [
  { nome: 'Capacete com jugular', uso: 'Proteção contra queda de materiais e impactos' },
  { nome: 'Óculos de segurança', uso: 'Poeira, fragmentos e respingos' },
  { nome: 'Protetor auricular', uso: 'Frentes de lavra, britagem e oficinas' },
  { nome: 'Colete refletivo', uso: 'Visibilidade para operadores de equipamentos' },
  { nome: 'Botina com biqueira', uso: 'Impacto, perfuração e terreno irregular' },
  { nome: 'Luvas por tarefa', uso: 'Mecânica, química, elétrica ou anticorte' },
  { nome: 'Respirador PFF2', uso: 'Controle de poeira e sílica' },
  { nome: 'Cinto paraquedista', uso: 'Qualquer atividade acima de 2 metros' },
]

export const PROGRAMAS_SEGURANCA = [
  { sigla: 'DDS', titulo: 'Diálogo Diário de Segurança', texto: '15 minutos no início de cada turno para revisar riscos do dia, incidentes recentes e lições aprendidas.' },
  { sigla: 'APR', titulo: 'Análise Preliminar de Risco', texto: 'Antes de toda tarefa não rotineira, a equipe identifica perigos e controles e assina a permissão de trabalho.' },
  { sigla: 'NR-22', titulo: 'Formação em mineração', texto: 'Treinamento admissional e reciclagem anual obrigatória sobre segurança e saúde ocupacional na mineração.' },
  { sigla: 'PCMSO', titulo: 'Saúde ocupacional', texto: 'Exames periódicos, audiometria, monitoramento de poeira respirável e acompanhamento médico nas unidades.' },
  { sigla: 'PAE', titulo: 'Simulados de emergência', texto: 'Brigadas próprias e simulados trimestrais de incêndio, resgate e evacuação com as comunidades vizinhas.' },
  { sigla: 'Fadiga', titulo: 'Gestão de fadiga', texto: 'Sensores na cabine dos caminhões alertam o operador e o centro de controle ao primeiro sinal de sonolência.' },
]

export const NORMAS = [
  { nr: 'NR-22', tema: 'Segurança e saúde na mineração' },
  { nr: 'NR-06', tema: 'Equipamentos de proteção individual' },
  { nr: 'NR-35', tema: 'Trabalho em altura' },
  { nr: 'NR-33', tema: 'Espaços confinados' },
  { nr: 'NR-10', tema: 'Instalações e serviços em eletricidade' },
  { nr: 'NR-12', tema: 'Máquinas e equipamentos' },
]

// Taxa de frequência de acidentes com afastamento (por milhão de horas trabalhadas)
export const TAXA_FREQUENCIA = [
  { ano: 2019, valor: 1.84 },
  { ano: 2020, valor: 1.52 },
  { ano: 2021, valor: 1.21 },
  { ano: 2022, valor: 0.94 },
  { ano: 2023, valor: 0.71 },
  { ano: 2024, valor: 0.48 },
  { ano: 2025, valor: 0.36 },
]
export const REFERENCIA_SETOR_TF = 1.1 // média fictícia do setor, para comparação

/* ------------------------------------------------------------------ */
/* Parceiros (instituições fictícias)                                  */
/* ------------------------------------------------------------------ */

export const PARCEIROS = [
  {
    area: 'saude',
    titulo: 'Saúde',
    texto: 'Atendimento médico nas comunidades, saúde ocupacional e prevenção.',
    itens: [
      { nome: 'Hospital Regional Vale do Itaúna', cidade: 'Itaúna/MG', descricao: 'Ala de traumatologia equipada pela Serra Alta e referência para emergências das minas.', destaque: '18 leitos de UTI' },
      { nome: 'Instituto Respira Minas', cidade: 'Belo Horizonte/MG', descricao: 'Pesquisa e monitoramento da saúde respiratória de trabalhadores e moradores do entorno.', destaque: '3.200 exames/ano' },
      { nome: 'Saúde Sobre Rodas', cidade: 'Parauapebas/PA', descricao: 'Unidades móveis de atendimento básico e odontológico em comunidades rurais.', destaque: '42 comunidades' },
    ],
  },
  {
    area: 'educacao',
    titulo: 'Educação',
    texto: 'Formação técnica, bolsas de estudo e educação básica nas cidades onde operamos.',
    itens: [
      { nome: 'Escola Técnica Serra Alta', cidade: 'Itaúna/MG', descricao: 'Cursos gratuitos de mineração, mecânica e eletrotécnica com prioridade para jovens locais.', destaque: '680 formados' },
      { nome: 'Universidade Federal do Quadrilátero', cidade: 'Ouro Preto/MG', descricao: 'Laboratório de geotecnia e bolsas de iniciação científica em engenharia de minas.', destaque: '40 bolsas/ano' },
      { nome: 'Programa Ler na Serra', cidade: 'Congonhas/MG', descricao: 'Bibliotecas comunitárias e reforço escolar no contraturno em escolas públicas.', destaque: '12 escolas' },
    ],
  },
  {
    area: 'seguranca',
    titulo: 'Segurança',
    texto: 'Treinamento, resposta a emergências e cultura de prevenção.',
    itens: [
      { nome: 'Centro de Treinamento em Resgate Técnico', cidade: 'Congonhas/MG', descricao: 'Formação de brigadistas em resgate em altura, espaço confinado e combate a incêndio.', destaque: '450 brigadistas' },
      { nome: 'Corpo de Bombeiros Voluntários do Pará', cidade: 'Canaã dos Carajás/PA', descricao: 'Apoio a equipamentos e simulados conjuntos de emergência com as comunidades.', destaque: '4 simulados/ano' },
      { nome: 'Observatório de Segurança na Mineração', cidade: 'Belo Horizonte/MG', descricao: 'Troca de dados sobre incidentes e boas práticas entre mineradoras da região.', destaque: '23 empresas' },
    ],
  },
  {
    area: 'ambiental',
    titulo: 'Meio ambiente',
    texto: 'Recuperação de áreas, proteção da água e da biodiversidade.',
    itens: [
      { nome: 'Fundação Mata Viva', cidade: 'Itaúna/MG', descricao: 'Produção de mudas nativas e recuperação de nascentes na bacia do rio São João.', destaque: '310 nascentes' },
      { nome: 'Instituto Onça do Cerrado', cidade: 'Congonhas/MG', descricao: 'Monitoramento da fauna com armadilhas fotográficas e corredores ecológicos.', destaque: '96 espécies' },
      { nome: 'Rede Águas do Carajás', cidade: 'Parauapebas/PA', descricao: 'Análise independente da qualidade da água com participação das comunidades.', destaque: '46 pontos' },
    ],
  },
]
