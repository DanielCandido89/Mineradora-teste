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
  gerente: 'Gerente',
  rh: 'Recursos Humanos',
  financeiro: 'Financeiro',
  operacoes: 'Operações',
}

// O que cada perfil vê (aparece como ajuda na tela de Usuários)
export const DESCRICAO_PAPEIS = {
  admin: 'Tudo, inclusive denúncias e o cadastro de usuários.',
  gerente: 'Todos os módulos, menos denúncias e usuários.',
  rh: 'Visão geral, funcionários, vagas, candidaturas e mensagens.',
  financeiro: 'Visão geral e financeiro.',
  operacoes: 'Visão geral, produção e equipamentos.',
}

export const PERMISSOES = {
  dashboard: ['admin', 'gerente', 'financeiro', 'operacoes', 'rh'],
  funcionarios: ['admin', 'gerente', 'rh'],
  financeiro: ['admin', 'gerente', 'financeiro'],
  producao: ['admin', 'gerente', 'operacoes'],
  equipamentos: ['admin', 'gerente', 'operacoes'],
  vagas: ['admin', 'gerente', 'rh'],
  contatos: ['admin', 'gerente', 'rh'],
  // Denúncias são sigilosas: só a administração (comitê de ética) acessa.
  // O gerente fica de fora porque uma denúncia pode ser justamente sobre a chefia.
  denuncias: ['admin'],
  candidaturas: ['admin', 'gerente', 'rh'],
  // Criar logins e mudar perfis: só o admin (senão alguém poderia se promover a admin)
  usuarios: ['admin'],
  // Histórico de quem fez o quê: só o admin (mostra ações de todos os perfis, inclusive em denúncias)
  atividades: ['admin'],
  // Relatório mensal em PDF: cada perfil recebe só as seções que pode ver (financeiro e/ou produção)
  relatorios: ['admin', 'gerente', 'financeiro', 'operacoes'],
}

// Nomes dos módulos no histórico de atividades (filtro e etiqueta na tela)
export const MODULOS_ATIVIDADE = {
  acesso: 'Acesso',
  financeiro: 'Financeiro',
  producao: 'Produção',
  equipamentos: 'Equipamentos',
  funcionarios: 'Funcionários',
  vagas: 'Vagas',
  candidaturas: 'Candidaturas',
  contatos: 'Mensagens',
  denuncias: 'Denúncias',
  usuarios: 'Usuários',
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
