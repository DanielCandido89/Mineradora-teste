import { db } from '../../database/connection.js'
import { podeAcessar } from '../../middlewares/auth.js'

// Lista os meses da janela ('AAAA-MM'), do mais antigo ao atual (o último está em andamento)
function ultimosMeses(qtd = 13) {
  const hoje = new Date()
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - (qtd - 1 - i), 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

// Janela: 12 meses fechados + o mês atual
const INICIO_JANELA = `date('now', 'localtime', 'start of month', '-12 months')`
const INICIO_MES_ATUAL = `date('now', 'localtime', 'start of month')`

const variacao = (atual, anterior) => (anterior ? (atual - anterior) / anterior : null)

function resumoFinanceiro(meses) {
  const linhas = db
    .prepare(
      `SELECT strftime('%Y-%m', data) AS mes,
         SUM(CASE WHEN tipo = 'receita' THEN valor ELSE 0 END) AS receitas,
         SUM(CASE WHEN tipo = 'despesa' THEN valor ELSE 0 END) AS despesas
       FROM lancamentos WHERE data >= ${INICIO_JANELA}
       GROUP BY mes`,
    )
    .all()
  const porMes = Object.fromEntries(linhas.map((l) => [l.mes, l]))
  const serie = meses.map((mes) => {
    const { receitas = 0, despesas = 0 } = porMes[mes] ?? {}
    return { mes, receitas, despesas, lucro: receitas - despesas }
  })

  // Comparação: último mês fechado x o anterior a ele (o mês atual ainda está em andamento)
  const fechado = serie.at(-2)
  const antes = serie.at(-3)
  const total = serie.slice(0, -1).reduce((acc, m) => ({ receitas: acc.receitas + m.receitas, despesas: acc.despesas + m.despesas }), { receitas: 0, despesas: 0 })

  const despesasPorCategoria = db
    .prepare(
      `SELECT categoria, SUM(valor) AS valor FROM lancamentos
       WHERE tipo = 'despesa' AND data >= ${INICIO_JANELA} AND data < ${INICIO_MES_ATUAL}
       GROUP BY categoria ORDER BY valor DESC`,
    )
    .all()

  const ultimosLancamentos = db
    .prepare(
      `SELECT l.id, l.tipo, l.descricao, l.categoria, l.valor, l.data, u.nome AS unidade_nome
       FROM lancamentos l LEFT JOIN unidades u ON u.id = l.unidade_id
       ORDER BY l.data DESC, l.id DESC LIMIT 6`,
    )
    .all()

  return {
    serie,
    mesFechado: {
      mes: fechado.mes,
      receitas: fechado.receitas,
      despesas: fechado.despesas,
      lucro: fechado.lucro,
      margem: fechado.receitas ? fechado.lucro / fechado.receitas : 0,
      variacaoReceitas: variacao(fechado.receitas, antes.receitas),
      variacaoLucro: variacao(fechado.lucro, antes.lucro),
    },
    acumulado12m: { ...total, lucro: total.receitas - total.despesas },
    despesasPorCategoria,
    ultimosLancamentos,
  }
}

function resumoOperacoes(meses) {
  const unidades = db.prepare('SELECT id, nome, minerio FROM unidades ORDER BY id').all()
  const linhas = db
    .prepare(
      `SELECT strftime('%Y-%m', data) AS mes, unidade_id, SUM(toneladas) AS toneladas
       FROM producao WHERE data >= ${INICIO_JANELA}
       GROUP BY mes, unidade_id`,
    )
    .all()

  const serie = meses.map((mes) => {
    const item = { mes, total: 0 }
    for (const u of unidades) {
      const t = linhas.find((l) => l.mes === mes && l.unidade_id === u.id)?.toneladas ?? 0
      item[`u${u.id}`] = t
      item.total += t
    }
    return item
  })

  const equipamentos = db
    .prepare(
      `SELECT
         SUM(status = 'operando') AS operando,
         SUM(status = 'manutencao') AS manutencao,
         SUM(status = 'parado') AS parado,
         SUM(proxima_manutencao < date('now', 'localtime')) AS atrasadas,
         COUNT(*) AS total
       FROM equipamentos`,
    )
    .get()

  const proximasManutencoes = db
    .prepare(
      `SELECT e.id, e.codigo, e.nome, e.proxima_manutencao, e.status, u.nome AS unidade_nome
       FROM equipamentos e LEFT JOIN unidades u ON u.id = e.unidade_id
       WHERE e.proxima_manutencao IS NOT NULL
       ORDER BY e.proxima_manutencao LIMIT 6`,
    )
    .all()

  const fechado = serie.at(-2)
  const antes = serie.at(-3)

  return {
    unidades,
    serie,
    mesFechado: { mes: fechado.mes, toneladas: fechado.total, variacao: variacao(fechado.total, antes.total) },
    acumulado12m: serie.slice(0, -1).reduce((s, m) => s + m.total, 0),
    equipamentos,
    proximasManutencoes,
  }
}

function resumoPessoas() {
  const porStatus = Object.fromEntries(
    db.prepare('SELECT status, COUNT(*) AS total FROM funcionarios GROUP BY status').all().map((l) => [l.status, l.total]),
  )
  const { folha } = db.prepare(`SELECT IFNULL(SUM(salario), 0) AS folha FROM funcionarios WHERE status <> 'desligado'`).get()
  const porSetor = db
    .prepare(`SELECT setor, COUNT(*) AS total FROM funcionarios WHERE status <> 'desligado' GROUP BY setor ORDER BY total DESC`)
    .all()
  const { naoLidas } = db.prepare('SELECT COUNT(*) AS naoLidas FROM contatos WHERE lido = 0').get()
  const { abertas } = db.prepare('SELECT COUNT(*) AS abertas FROM vagas WHERE ativa = 1').get()

  return {
    porStatus,
    ativos: porStatus.ativo ?? 0,
    quadro: (porStatus.ativo ?? 0) + (porStatus.ferias ?? 0) + (porStatus.afastado ?? 0),
    folhaMensal: folha,
    porSetor,
    mensagensNaoLidas: naoLidas,
    vagasAbertas: abertas,
  }
}

/** Monta o dashboard com apenas as seções que o papel do usuário pode ver. */
export function montarDashboard(papel) {
  const meses = ultimosMeses(13)
  return {
    meses,
    financeiro: podeAcessar(papel, 'financeiro') ? resumoFinanceiro(meses) : null,
    operacoes: podeAcessar(papel, 'producao') ? resumoOperacoes(meses) : null,
    pessoas: podeAcessar(papel, 'funcionarios') ? resumoPessoas() : null,
  }
}
