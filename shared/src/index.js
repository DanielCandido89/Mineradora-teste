// =====================================================================
//  Constantes compartilhadas entre a API, o painel e o site.
//  Mudou aqui, muda nos três lugares.
// =====================================================================

export const EMPRESA = {
  nome: 'Serra Alta Mineração',
  fundacao: 1998,
  sede: 'Rod. MG-050, km 120 — Itaúna/MG',
  telefone: '(31) 0000-0000',
  email: 'contato@serraalta.example',
}

// Papéis de acesso ao painel e o que cada um pode ver
export const PAPEIS = {
  admin: 'Administrador',
  rh: 'Recursos Humanos',
  financeiro: 'Financeiro',
  operacoes: 'Operações',
}

export const PERMISSOES = {
  dashboard: ['admin', 'financeiro', 'operacoes', 'rh'],
  funcionarios: ['admin', 'rh'],
  financeiro: ['admin', 'financeiro'],
  producao: ['admin', 'operacoes'],
  equipamentos: ['admin', 'operacoes'],
  vagas: ['admin', 'rh'],
  contatos: ['admin', 'rh'],
  // Denúncias são sigilosas: só a administração (comitê de ética) acessa
  denuncias: ['admin'],
  candidaturas: ['admin', 'rh'],
}

export const MINERIOS = {
  ferro: { nome: 'Minério de ferro', simbolo: 'Fe', unidadeTeor: '%' },
  cobre: { nome: 'Cobre', simbolo: 'Cu', unidadeTeor: '%' },
  ouro: { nome: 'Ouro', simbolo: 'Au', unidadeTeor: 'g/t' },
}

export const SETORES = [
  'Extração',
  'Beneficiamento',
  'Manutenção',
  'Segurança',
  'Meio Ambiente',
  'Geologia',
  'Logística',
  'Administrativo',
]

export const STATUS_FUNCIONARIO = {
  ativo: 'Ativo',
  ferias: 'Férias',
  afastado: 'Afastado',
  desligado: 'Desligado',
}

export const TURNOS = ['A', 'B', 'C', 'Administrativo']

export const CATEGORIAS = {
  receita: [
    'Venda de minério de ferro',
    'Venda de cobre',
    'Venda de ouro',
    'Outras receitas',
  ],
  despesa: [
    'Folha de pagamento',
    'Combustível',
    'Manutenção de máquinas',
    'Energia elétrica',
    'Licenças e impostos',
    'Transporte',
    'Explosivos e insumos',
    'Meio ambiente',
    'Outras despesas',
  ],
}

export const STATUS_EQUIPAMENTO = {
  operando: 'Operando',
  manutencao: 'Em manutenção',
  parado: 'Parado',
}

export const TIPOS_EQUIPAMENTO = [
  'Escavadeira',
  'Caminhão fora de estrada',
  'Perfuratriz',
  'Carregadeira',
  'Britador',
  'Correia transportadora',
  'Trator de esteira',
]

export const ASSUNTOS_CONTATO = [
  'Investimentos',
  'Fornecedores',
  'Trabalhe conosco',
  'Imprensa',
  'Comunidade',
  'Outros',
]

export const TIPOS_CONTRATO = ['CLT', 'Estágio', 'Trainee', 'Temporário']

// ---------- Canal de denúncias ----------
export const CATEGORIAS_DENUNCIA = [
  'Segurança do trabalho',
  'Assédio moral ou sexual',
  'Discriminação',
  'Fraude ou corrupção',
  'Meio ambiente',
  'Conflito de interesses',
  'Outros',
]

export const STATUS_DENUNCIA = {
  recebida: 'Recebida',
  em_analise: 'Em análise',
  concluida: 'Concluída',
  arquivada: 'Arquivada',
}

// ---------- Área do candidato ----------
// Em ordem crescente: a posição na lista é usada para comparar níveis
export const ESCOLARIDADES = [
  'Ensino fundamental',
  'Ensino médio',
  'Técnico',
  'Superior (cursando)',
  'Superior',
  'Pós-graduação',
]

export const STATUS_CANDIDATURA = {
  enviada: 'Enviada',
  em_analise: 'Em análise',
  entrevista: 'Entrevista',
  aprovada: 'Aprovada',
  nao_selecionada: 'Não selecionada',
}

// Currículo em PDF: até 5 MB
export const CURRICULO_TAMANHO_MAX = 5 * 1024 * 1024
