// =====================================================================
//  Dados de exemplo — gera 12 meses de histórico a partir de hoje.
//  Usa um gerador com semente: os números são sempre os mesmos.
// =====================================================================
import bcrypt from 'bcryptjs'
import { CATEGORIAS } from '@serra-alta/shared'
import { pdfSimples } from '../utils/pdf.js'
import { db, transaction } from './connection.js'
import { criarRandom } from '../utils/random.js'
import { hojeISO, somarDias, toISODate } from '../utils/dates.js'

const SENHA_PADRAO = 'serra123'

const UNIDADES = [
  {
    nome: 'Mina Serra Alta', cidade: 'Itaúna', uf: 'MG', minerio: 'ferro', tipo_lavra: 'Céu aberto',
    inicio_operacao: 1998, capacidade_anual_t: 5_000_000, teor: [62, 65], precoPorTonelada: 180,
    descricao: 'Unidade fundadora da empresa. Lavra a céu aberto com planta de beneficiamento a úmido e pátio ferroviário próprio.',
  },
  {
    nome: 'Mina Pico do Corvo', cidade: 'Congonhas', uf: 'MG', minerio: 'ferro', tipo_lavra: 'Céu aberto',
    inicio_operacao: 2006, capacidade_anual_t: 4_000_000, teor: [60, 64], precoPorTonelada: 172,
    descricao: 'Segunda frente de minério de ferro, com britagem semimóvel e empilhamento de rejeito a seco.',
  },
  {
    nome: 'Complexo Rio Vermelho', cidade: 'Canaã dos Carajás', uf: 'PA', minerio: 'cobre', tipo_lavra: 'Céu aberto',
    inicio_operacao: 2013, capacidade_anual_t: 2_000_000, teor: [0.8, 1.1], precoPorTonelada: 320,
    descricao: 'Produção de concentrado de cobre por flotação, escoado por rodovia até o terminal portuário.',
  },
  {
    nome: 'Mina Veio Dourado', cidade: 'Nova Lima', uf: 'MG', minerio: 'ouro', tipo_lavra: 'Subterrânea',
    inicio_operacao: 2016, capacidade_anual_t: 600_000, teor: [4.2, 6.8], precoPorTonelada: 1900,
    descricao: 'Mina subterrânea com rampa de acesso, ventilação monitorada e rastreabilidade de origem do ouro.',
  },
]

const USUARIOS = [
  { nome: 'Administrador', email: 'admin@serraalta.com', papel: 'admin' },
  { nome: 'Marcos Vieira', email: 'gerente@serraalta.com', papel: 'gerente' },
  { nome: 'Luciana Ramos', email: 'rh@serraalta.com', papel: 'rh' },
  { nome: 'Paulo Henrique', email: 'financeiro@serraalta.com', papel: 'financeiro' },
  { nome: 'Juliana Prado', email: 'operacoes@serraalta.com', papel: 'operacoes' },
]

const NOMES = ['Carlos', 'Juliana', 'Roberto', 'Ana', 'Marcos', 'Fernanda', 'Paulo', 'Beatriz', 'Diego', 'Larissa',
  'Rafael', 'Camila', 'Thiago', 'Patrícia', 'Eduardo', 'Mariana', 'Gustavo', 'Aline', 'Leandro', 'Vanessa',
  'Rodrigo', 'Tatiane', 'Fábio', 'Priscila', 'André', 'Débora', 'Wellington', 'Simone', 'Márcio', 'Renata']
const SOBRENOMES = ['Menezes', 'Prado', 'Lima', 'Souza', 'Teixeira', 'Rocha', 'Henrique', 'Alves', 'Costa', 'Ferreira',
  'Gomes', 'Ribeiro', 'Carvalho', 'Martins', 'Barbosa', 'Moreira', 'Nunes', 'Cardoso', 'Pereira', 'Batista']

// setor -> cargos possíveis com faixa salarial
const CARGOS = {
  'Extração': [['Operador de escavadeira', 4800, 6200], ['Motorista de caminhão fora de estrada', 4200, 5600], ['Engenheiro de minas', 12500, 17500], ['Blaster (técnico em desmonte)', 6200, 7800]],
  'Beneficiamento': [['Operador de planta', 4300, 5400], ['Técnico de processos', 6000, 7600], ['Engenheiro de processos', 12000, 16000]],
  'Manutenção': [['Mecânico de equipamentos pesados', 5200, 6800], ['Eletricista industrial', 5400, 7000], ['Planejador de manutenção', 8200, 10500]],
  'Segurança': [['Técnico de segurança do trabalho', 5800, 7200], ['Engenheiro de segurança', 12000, 15500]],
  'Meio Ambiente': [['Analista ambiental', 7200, 9200], ['Técnico em meio ambiente', 4600, 5800]],
  'Geologia': [['Geólogo', 11500, 16500], ['Técnico em geologia', 5200, 6600]],
  'Logística': [['Analista de logística', 6400, 8400], ['Operador de pátio ferroviário', 4200, 5200]],
  'Administrativo': [['Analista financeiro', 7000, 9500], ['Analista de RH', 6200, 8200], ['Gerente administrativo', 15000, 20000], ['Assistente administrativo', 3400, 4400]],
}

const FABRICANTES = ['Ferrox', 'Montebravo', 'Granitec', 'Andina Pesados', 'Taurus Mining']

const VAGAS = [
  { titulo: 'Operador(a) de Escavadeira', setor: 'Extração', unidade: 0, tipo_contrato: 'CLT',
    escolaridade: 'Ensino médio', experiencia: '2 anos operando escavadeiras', quantidade: 4,
    descricao: 'Operar escavadeiras hidráulicas de grande porte na frente de lavra, seguindo plano de mina e normas de segurança.',
    requisitos: 'Ensino médio completo\nCNH categoria D\nExperiência mínima de 2 anos com escavadeiras\nDisponibilidade para turnos' },
  { titulo: 'Engenheiro(a) de Processos Júnior', setor: 'Beneficiamento', unidade: 2, tipo_contrato: 'CLT',
    escolaridade: 'Superior', experiencia: 'Não exigida (estágio na área é um diferencial)', quantidade: 1,
    descricao: 'Acompanhar indicadores da planta de flotação de cobre e propor melhorias de recuperação metalúrgica.',
    requisitos: 'Engenharia Química, de Minas ou Metalúrgica\nConhecimento em balanço de massa\nInglês intermediário' },
  { titulo: 'Técnico(a) de Segurança do Trabalho', setor: 'Segurança', unidade: 3, tipo_contrato: 'CLT',
    escolaridade: 'Técnico', experiencia: '1 ano em segurança industrial', quantidade: 2,
    descricao: 'Atuar na mina subterrânea com inspeções, DDS, análise de risco e investigação de incidentes.',
    requisitos: 'Curso técnico em Segurança do Trabalho com registro ativo\nNR-22 e NR-33\nExperiência em mineração subterrânea (desejável)' },
  { titulo: 'Programa Trainee 2027', setor: 'Administrativo', unidade: null, tipo_contrato: 'Trainee',
    escolaridade: 'Superior', experiencia: 'Não exigida', quantidade: 12,
    descricao: 'Programa de 18 meses com job rotation entre operação, sustentabilidade e áreas corporativas.',
    requisitos: 'Graduação concluída entre 2024 e 2026\nDisponibilidade para mudança\nInglês avançado' },
  { titulo: 'Estágio em Meio Ambiente', setor: 'Meio Ambiente', unidade: 1, tipo_contrato: 'Estágio',
    escolaridade: 'Superior (cursando)', experiencia: 'Não exigida', quantidade: 3,
    descricao: 'Apoiar o monitoramento de qualidade da água, recuperação de áreas degradadas e relatórios ambientais.',
    requisitos: 'Cursando Engenharia Ambiental, Biologia ou Geografia\nPacote Office\nCNH B (desejável)' },
  { titulo: 'Eletricista de Manutenção Industrial', setor: 'Manutenção', unidade: 0, tipo_contrato: 'CLT',
    escolaridade: 'Técnico', experiencia: '2 anos em manutenção elétrica industrial', quantidade: 3,
    descricao: 'Manutenção preventiva e corretiva em painéis, motores e subestações da planta de beneficiamento.',
    requisitos: 'Curso técnico em Eletrotécnica ou Eletromecânica\nNR-10 (básico e SEP)\nLeitura de diagramas elétricos\nDisponibilidade para turnos' },
  { titulo: 'Auxiliar de Produção', setor: 'Beneficiamento', unidade: 1, tipo_contrato: 'CLT',
    escolaridade: 'Ensino fundamental', experiencia: 'Não exigida (treinamento completo na admissão)', quantidade: 8,
    descricao: 'Apoiar a operação da planta de britagem e peneiramento: limpeza de correias, inspeções visuais e coleta de amostras.',
    requisitos: 'Ensino fundamental completo\nDisponibilidade para turnos de revezamento\nMorar em Congonhas ou região (desejável)' },
  { titulo: 'Mecânico(a) de Equipamentos Pesados', setor: 'Manutenção', unidade: 1, tipo_contrato: 'CLT', ativa: 0,
    escolaridade: 'Técnico', experiencia: '3 anos com equipamentos pesados', quantidade: 2,
    descricao: 'Manutenção corretiva e preventiva em caminhões fora de estrada e carregadeiras.',
    requisitos: 'Curso técnico em Mecânica\nExperiência com sistemas hidráulicos\nDisponibilidade para turnos' },
]

const CONTATOS = [
  ['Marina Albuquerque', 'marina.alb@exemplo.com', 'Investimentos', 'Olá! Gostaria de receber o último relatório de resultados e saber se há agenda de visitas para investidores.'],
  ['Transportes Vale Verde', 'comercial@valeverde.exemplo', 'Fornecedores', 'Somos uma transportadora com frota de 60 bitrens e gostaríamos de nos cadastrar como fornecedores.'],
  ['João Victor Santos', 'jvsantos@exemplo.com', 'Trabalhe conosco', 'Tenho 4 anos de experiência como operador de escavadeira e tenho interesse na vaga em Itaúna.', 0],
  ['Revista Minério Hoje', 'pauta@minerio.exemplo', 'Imprensa', 'Estamos preparando uma matéria sobre reuso de água na mineração e gostaríamos de entrevistar alguém da área ambiental.'],
  ['Associação de Moradores do Bairro Alto', 'contato@bairroalto.exemplo', 'Comunidade', 'Gostaríamos de agendar uma reunião sobre o tráfego de caminhões na estrada vicinal.'],
  ['Letícia Moura', 'leticia.moura@exemplo.com', 'Trabalhe conosco', 'Sou estudante de Engenharia Ambiental (7º período) e me interessei pelo estágio.', 4],
  ['Henrique Duarte', 'hduarte@exemplo.com', 'Investimentos', 'A empresa tem planos de abrir capital nos próximos anos?'],
  ['Explosivos Serrano Ltda.', 'vendas@serrano.exemplo', 'Fornecedores', 'Gostaríamos de apresentar nossa nova linha de emulsões bombeáveis para desmonte.'],
]

/**
 * Insere muitas linhas com poucos comandos: "INSERT ... VALUES (...), (...), (...)".
 * Com o banco na internet (Railway), mandar uma linha por vez levaria minutos.
 */
async function inserirVarios(tabela, colunas, linhas) {
  const POR_VEZ = 500
  for (let i = 0; i < linhas.length; i += POR_VEZ) {
    const lote = linhas.slice(i, i + POR_VEZ)
    const grupo = `(${colunas.map(() => '?').join(', ')})`
    await db.run(
      `INSERT INTO ${tabela} (${colunas.join(', ')}) VALUES ${lote.map(() => grupo).join(', ')}`,
      ...lote.flat(),
    )
  }
}

/** Insere uma linha e devolve o id criado. */
const inserirUm = async (sql, ...valores) => (await db.get(`${sql} RETURNING id`, ...valores)).id

/** Insere todos os dados de exemplo. Espera um banco com tabelas vazias. */
export async function seed() {
  const rnd = criarRandom(1998)
  const hoje = hojeISO()
  const agora = new Date()
  const inicio = toISODate(new Date(agora.getFullYear(), agora.getMonth() - 12, 1)) // 12 meses fechados + o mês atual

  await transaction(async () => {
    // ---------- Usuários ----------
    const hash = bcrypt.hashSync(SENHA_PADRAO, 10)
    await inserirVarios('usuarios', ['nome', 'email', 'senha_hash', 'papel'], USUARIOS.map((u) => [u.nome, u.email, hash, u.papel]))

    // ---------- Unidades ----------
    const unidadeIds = []
    for (const u of UNIDADES) {
      const { teor: _t, precoPorTonelada: _p, ...dados } = u
      unidadeIds.push(await inserirUm(`INSERT INTO unidades (nome, cidade, uf, minerio, tipo_lavra, inicio_operacao, capacidade_anual_t, descricao)
        VALUES (:nome, :cidade, :uf, :minerio, :tipo_lavra, :inicio_operacao, :capacidade_anual_t, :descricao)`, dados))
    }

    // ---------- Funcionários ----------
    const funcionarios = []
    const usados = new Set()
    for (let i = 1; i <= 72; i++) {
      let nome
      do {
        nome = `${rnd.escolher(NOMES)} ${rnd.escolher(SOBRENOMES)}`
      } while (usados.has(nome))
      usados.add(nome)

      const setor = rnd.escolher(Object.keys(CARGOS))
      const [cargo, min, max] = rnd.escolher(CARGOS[setor])
      const unidade = setor === 'Administrativo' ? unidadeIds[0] : rnd.escolher(unidadeIds)
      const anoAdm = rnd.inteiro(2004, 2026)
      const admissao = toISODate(new Date(anoAdm, rnd.inteiro(0, anoAdm === 2026 ? 9 : 11), rnd.inteiro(1, 28)))
      const sorteio = rnd.next()
      const status = sorteio < 0.84 ? 'ativo' : sorteio < 0.92 ? 'ferias' : sorteio < 0.97 ? 'afastado' : 'desligado'
      const turno = setor === 'Administrativo' ? 'Administrativo' : rnd.escolher(['A', 'B', 'C'])
      const email = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@serraalta.com'

      funcionarios.push([`SA${String(i).padStart(5, '0')}`, nome, email, cargo, setor, unidade,
        Math.round(rnd.entre(min, max) / 50) * 50, admissao, turno, status])
    }
    await inserirVarios('funcionarios',
      ['matricula', 'nome', 'email', 'cargo', 'setor', 'unidade_id', 'salario', 'admissao', 'turno', 'status'], funcionarios)

    // ---------- Produção diária ----------
    const producao = []
    const producaoMensal = {} // 'AAAA-MM' -> [t por unidade]
    for (let dia = inicio; dia <= hoje; dia = somarDias(dia, 1)) {
      const mes = Number(dia.slice(5, 7))
      const chuva = [12, 1, 2, 3].includes(mes) ? 0.82 : 1 // período chuvoso reduz a lavra a céu aberto
      UNIDADES.forEach((u, i) => {
        const fatorChuva = u.tipo_lavra === 'Subterrânea' ? 1 : chuva
        const paradaProgramada = rnd.chance(0.02) ? 0.35 : 1
        const t = Math.round((u.capacidade_anual_t / 365) * rnd.entre(0.86, 1.06) * fatorChuva * paradaProgramada)
        const teor = Number(rnd.entre(...u.teor).toFixed(2))
        producao.push([dia, unidadeIds[i], t, teor])
        const chave = dia.slice(0, 7)
        producaoMensal[chave] ??= UNIDADES.map(() => 0)
        producaoMensal[chave][i] += t
      })
    }
    await inserirVarios('producao', ['data', 'unidade_id', 'toneladas', 'teor'], producao)

    // ---------- Lançamentos financeiros ----------
    const lancamentos = []
    const insLanc = (...valores) => lancamentos.push([...valores, 1]) // criado_por = 1 (admin)
    const catReceita = { ferro: CATEGORIAS.receita[0], cobre: CATEGORIAS.receita[1], ouro: CATEGORIAS.receita[2] }
    // participação de cada despesa sobre a receita (aprox.)
    const despesas = [
      ['Folha de pagamento', 'Folha de pagamento e encargos', 0.085, 28],
      ['Combustível', 'Diesel da frota de mina', 0.13, 6],
      ['Manutenção de máquinas', 'Peças e serviços de manutenção', 0.1, 14],
      ['Energia elétrica', 'Fatura de energia', 0.09, 10],
      ['Licenças e impostos', 'CFEM e taxas ambientais', 0.075, 20],
      ['Transporte', 'Frete até o porto/cliente', 0.11, 18],
      ['Explosivos e insumos', 'Explosivos, reagentes e insumos', 0.045, 8],
      ['Meio ambiente', 'Monitoramento e recuperação ambiental', 0.02, 22],
    ]

    for (const [mesChave, toneladas] of Object.entries(producaoMensal)) {
      const [ano, mes] = mesChave.split('-').map(Number)
      const dataDoMes = (dia) => {
        const d = toISODate(new Date(ano, mes - 1, dia))
        return d <= hoje ? d : null
      }
      UNIDADES.forEach((u, i) => {
        const receita = toneladas[i] * u.precoPorTonelada * rnd.entre(0.95, 1.05)
        // receita faturada em duas parcelas no mês
        for (const [dia, parte] of [[14, 0.5], [28, 0.5]]) {
          const data = dataDoMes(dia)
          if (data) insLanc('receita', `Faturamento ${u.nome} — ${dia === 14 ? '1ª' : '2ª'} quinzena`, catReceita[u.minerio], Math.round(receita * parte), data, unidadeIds[i])
        }
        for (const [categoria, descricao, peso, dia] of despesas) {
          const data = dataDoMes(dia)
          if (data) insLanc('despesa', `${descricao} — ${u.nome}`, categoria, Math.round(receita * peso * rnd.entre(0.88, 1.15)), data, unidadeIds[i])
        }
      })
      const data = dataDoMes(25)
      if (data && rnd.chance(0.5)) insLanc('receita', 'Venda de sucata e materiais inservíveis', 'Outras receitas', Math.round(rnd.entre(180_000, 650_000)), data, null)
      if (data) insLanc('despesa', 'Despesas administrativas da sede', 'Outras despesas', Math.round(rnd.entre(1_200_000, 1_900_000)), data, null)
    }
    await inserirVarios('lancamentos',
      ['tipo', 'descricao', 'categoria', 'valor', 'data', 'unidade_id', 'criado_por'], lancamentos)

    // ---------- Equipamentos ----------
    const equipamentos = []
    const frota = [
      ['ESC', 'Escavadeira hidráulica', 'Escavadeira', 4],
      ['CFE', 'Caminhão fora de estrada 240t', 'Caminhão fora de estrada', 9],
      ['PERF', 'Perfuratriz rotativa', 'Perfuratriz', 3],
      ['CAR', 'Carregadeira de rodas', 'Carregadeira', 3],
      ['BRT', 'Britador cônico', 'Britador', 2],
      ['TCE', 'Correia transportadora TC', 'Correia transportadora', 2],
      ['TRE', 'Trator de esteira', 'Trator de esteira', 2],
    ]
    for (const [prefixo, nome, tipo, qtd] of frota) {
      for (let n = 1; n <= qtd; n++) {
        const unidade = rnd.escolher(unidadeIds)
        const ultima = somarDias(hoje, -rnd.inteiro(10, 100))
        const proxima = somarDias(ultima, 90)
        const s = rnd.next()
        const status = s < 0.78 ? 'operando' : s < 0.93 ? 'manutencao' : 'parado'
        equipamentos.push([`${prefixo}-${String(n).padStart(2, '0')}`, `${nome} ${n}`, tipo, rnd.escolher(FABRICANTES),
          rnd.inteiro(2012, 2025), unidade, status, Math.round(rnd.entre(4_000, 48_000)), ultima, proxima])
      }
    }
    await inserirVarios('equipamentos', ['codigo', 'nome', 'tipo', 'fabricante', 'ano', 'unidade_id', 'status', 'horimetro',
      'ultima_manutencao', 'proxima_manutencao'], equipamentos)

    // ---------- Vagas ----------
    const vagaIds = []
    for (const [i, v] of VAGAS.entries()) {
      vagaIds.push(await inserirUm(`INSERT INTO vagas (titulo, setor, unidade_id, tipo_contrato, descricao, requisitos,
        escolaridade, experiencia, quantidade, ativa, criada_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      v.titulo, v.setor, v.unidade === null ? null : unidadeIds[v.unidade], v.tipo_contrato,
      v.descricao, v.requisitos, v.escolaridade, v.experiencia, v.quantidade, v.ativa ?? 1, `${somarDias(hoje, -(i * 6 + 3))} 09:00:00`))
    }

    // ---------- Mensagens do site ----------
    await inserirVarios('contatos', ['nome', 'email', 'assunto', 'mensagem', 'vaga_id', 'lido', 'criado_em'],
      CONTATOS.map(([nome, email, assunto, mensagem, vaga], i) => [
        nome, email, assunto, mensagem, vaga === undefined ? null : vagaIds[vaga], i > 3 ? 1 : 0,
        `${somarDias(hoje, -i * 2)} ${String(8 + i).padStart(2, '0')}:15:00`,
      ]))

    // ---------- Área do candidato (contas do site) ----------
    // candidato@exemplo.com / serra123 já tem currículo, candidaturas e uma denúncia no histórico
    const CANDIDATOS = [
      { nome: 'Lucas Ferreira', email: 'candidato@exemplo.com', telefone: '(37) 99876-5432', cidade: 'Itaúna', uf: 'MG',
        escolaridade: 'Técnico', formacao: 'Técnico em Eletrotécnica — SENAI Itaúna (2021)', area: 'Manutenção',
        resumo: 'Eletricista com 3 anos de experiência em manutenção industrial. NR-10 básico e SEP em dia.',
        candidaturas: [[5, 'em_analise', 'Tenho NR-10 e SEP válidos e moro a 10 minutos da mina.', -6], [0, 'enviada', null, -2]] },
      { nome: 'Ana Beatriz Rocha', email: 'ana.rocha@exemplo.com', telefone: '(31) 98765-1122', cidade: 'Congonhas', uf: 'MG',
        escolaridade: 'Superior (cursando)', formacao: 'Engenharia Ambiental — 8º período', area: 'Meio Ambiente',
        resumo: 'Estudante com iniciação científica em monitoramento de qualidade da água.',
        candidaturas: [[4, 'entrevista', 'Tenho experiência com coleta e análise de amostras de água no laboratório da faculdade.', -9]] },
      { nome: 'Rafael Souza Lima', email: 'rafael.lima@exemplo.com', telefone: '(94) 99123-4567', cidade: 'Parauapebas', uf: 'PA',
        escolaridade: 'Superior', formacao: 'Engenharia de Minas — UFPA (2025)', area: 'Beneficiamento',
        resumo: 'Engenheiro recém-formado, estágio de 1 ano em planta de flotação.',
        candidaturas: [[1, 'aprovada', null, -15], [3, 'nao_selecionada', null, -20]] },
      { nome: 'Jéssica Martins', email: 'jessica.m@exemplo.com', telefone: '(31) 99555-7788', cidade: 'Ouro Preto', uf: 'MG',
        escolaridade: 'Técnico', formacao: 'Técnico em Segurança do Trabalho — IFMG (2022)', area: 'Segurança',
        resumo: 'Técnica de segurança com experiência em obras e NR-33.',
        candidaturas: [[2, 'enviada', 'Tenho NR-33 e disponibilidade imediata.', -1]] },
    ]
    const contaIds = []
    for (const [i, c] of CANDIDATOS.entries()) {
      const criado = `${somarDias(hoje, -30 - i * 5)} 14:00:00`
      const id = await inserirUm(`INSERT INTO contas (nome, email, senha_hash, telefone, cidade, uf, escolaridade, formacao,
        area_interesse, resumo, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c.nome, c.email, hash, c.telefone, c.cidade, c.uf, c.escolaridade, c.formacao, c.area, c.resumo, criado)
      const pdf = pdfSimples(`Currículo — ${c.nome}`, [
        `${c.cidade}/${c.uf} · ${c.telefone} · ${c.email}`, '',
        'FORMAÇÃO', c.formacao, '', 'RESUMO', c.resumo, '',
        'Documento de exemplo gerado automaticamente (empresa fictícia).',
      ])
      await db.run('INSERT INTO curriculos (conta_id, nome_arquivo, tamanho, dados, enviado_em) VALUES (?, ?, ?, ?, ?)',
        id, `curriculo-${c.nome.split(' ')[0].toLowerCase()}.pdf`, pdf.length, pdf, criado)
      await inserirVarios('candidaturas', ['conta_id', 'vaga_id', 'mensagem', 'status', 'criado_em', 'atualizado_em'],
        c.candidaturas.map(([vaga, status, mensagem, dias]) => [
          id, vagaIds[vaga], mensagem, status, `${somarDias(hoje, dias)} 10:30:00`,
          `${somarDias(hoje, status === 'enviada' ? dias : dias + 2)} ${status === 'enviada' ? '10:30:00' : '16:00:00'}`,
        ]))
      contaIds.push(id)
    }

    // ---------- Canal de denúncias ----------
    // Protocolos fixos para dar para testar a consulta no site (ex.: SA-DEMO-2026)
    const denuncias = []
    const DENUNCIAS = [
      ['SA-DEMO-2026', 'Segurança do trabalho', 0, -3, 'Na frente de lavra 3, caminhões estão trafegando sem respeitar a distância mínima das escavadeiras durante o carregamento, principalmente no turno da noite.', 1, null, null, 'em_analise', 'Recebemos sua denúncia. A equipe de Segurança fará inspeções surpresa no turno C nas próximas semanas.', -2],
      ['SA-7KQ2-M9XH', 'Assédio moral ou sexual', 1, -10, 'Um supervisor da área de manutenção grita com a equipe e faz ameaças de demissão na frente de todos quase diariamente.', 1, null, null, 'recebida', null, -1],
      ['SA-H4TR-28PW', 'Meio ambiente', 2, -25, 'Vi descarte de óleo usado em uma vala próxima à oficina de equipamentos, perto do córrego que passa atrás do pátio.', 0, 'Carlos Menezes', 'carlos.menezes@serraalta.com', 'concluida', 'Apuração concluída: o descarte irregular foi confirmado e corrigido. A área foi descontaminada e a equipe recebeu novo treinamento sobre resíduos.', -20],
      ['SA-C3VN-6YJE', 'Fraude ou corrupção', null, null, 'Suspeita de que um fornecedor de peças está sendo favorecido nas cotações sem justificativa técnica.', 1, null, null, 'recebida', null, 0],
      ['SA-LF8K-3QWN', 'Segurança do trabalho', 0, -14, 'Durante o processo seletivo visitei a oficina elétrica e vi um painel aberto, energizado, sem sinalização nem bloqueio, perto da área de circulação.', 0, 'Lucas Ferreira', 'candidato@exemplo.com', 'concluida', 'Obrigado pelo relato. O painel foi bloqueado no mesmo dia e a equipe da oficina passou por reciclagem de NR-10 e bloqueio/etiquetagem.', -12, 0],
    ]
    for (const [protocolo, categoria, unidade, diasOcorrido, descricao, anonimo, nome, email, status, resposta, diasCriacao, conta] of DENUNCIAS) {
      const criado = `${somarDias(hoje, diasCriacao - 1)} 19:40:00`
      denuncias.push([protocolo, categoria, unidade === null ? null : unidadeIds[unidade],
        diasOcorrido === null ? null : somarDias(hoje, diasOcorrido), descricao, anonimo, nome, email, status, resposta,
        criado, status === 'recebida' ? criado : `${somarDias(hoje, diasCriacao)} 10:05:00`, conta === undefined ? null : contaIds[conta]])
    }
    await inserirVarios('denuncias', ['protocolo', 'categoria', 'unidade_id', 'data_ocorrido', 'descricao', 'anonimo', 'nome',
      'email', 'status', 'resposta', 'criado_em', 'atualizado_em', 'conta_id'], denuncias)
  })
}

/** Popula o banco somente se ele estiver vazio (primeira execução). */
export async function seedIfEmpty() {
  const { total } = await db.get('SELECT COUNT(*) AS total FROM usuarios')
  if (total === 0) {
    await seed()
    return true
  }
  return false
}

export { SENHA_PADRAO, USUARIOS }
