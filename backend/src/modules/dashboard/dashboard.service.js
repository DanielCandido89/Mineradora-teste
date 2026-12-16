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

// Janela: 12 meses fechados + o mês atual (funções definidas no schema.sql)
const INICIO_JANELA = 'inicio_do_mes(-12)'
const INICIO_MES_ATUAL = 'inicio_do_mes()'

const variacao = (atual, anterior) => (anterior ? (atual - anterior) / anterior : null)

async function resumoFinanceiro(meses) {
  // substr(data, 1, 7) pega o "AAAA-MM" da data
  const linhas = await db.all(
    `SELECT substr(data, 1, 7) AS mes,
       SUM(CASE WHEN tipo = 'receita' THEN valor ELSE 0 END) AS receitas,
       SUM(CASE WHEN tipo = 'despesa' THEN valor ELSE 0 END) AS despesas
     FROM lancamentos WHERE data >= ${INICIO_JANELA}
     GROUP BY mes`,
  )
  const porMes = Object.fromEntries(linhas.map((l) => [l.mes, l]))
  const serie = meses.map((mes) => {
    const { receitas = 0, despesas = 0 } = porMes[mes] ?? {}
    return { mes, receitas, despesas, lucro: receitas - despesas }
  })

  // Comparação: último mês fechado x o anterior a ele (o mês atual ainda está em andamento)
  const fechado = serie.at(-2)
  const antes = serie.at(-3)
  const total = serie.slice(0, -1).reduce((acc, m) => ({ receitas: acc.receitas + m.receitas, despesas: acc.despesas + m.despesas }), { receitas: 0, despesas: 0 })

  const despesasPorCategoria = await db.all(
    `SELECT categoria, SUM(valor) AS valor FROM lancamentos
     WHERE tipo = 'despesa' AND data >= ${INICIO_JANELA} AND data < ${INICIO_MES_ATUAL}
     GROUP BY categoria ORDER BY valor DESC`,
  )

  const ultimosLancamentos = await db.all(
    `SELECT l.id, l.tipo, l.descricao, l.categoria, l.valor, l.data, u.nome AS unidade_nome
     FROM lancamentos l LEFT JOIN unidades u ON u.id = l.unidade_id
     ORDER BY l.data DESC, l.id DESC LIMIT 6`,
  )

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

async function resumoOperacoes(meses) {
  const unidades = await db.all('SELECT id, nome, minerio FROM unidades ORDER BY id')
  const linhas = await db.all(
    `SELECT substr(data, 1, 7) AS mes, unidade_id, SUM(toneladas) AS toneladas
     FROM producao WHERE data >= ${INICIO_JANELA}
     GROUP BY mes, unidade_id`,
  )

  const serie = meses.map((mes) => {
    const item = { mes, total: 0 }
    for (const u of unidades) {
      const t = linhas.find((l) => l.mes === mes && l.unidade_id === u.id)?.toneladas ?? 0
      item[`u${u.id}`] = t
      item.total += t
    }
    return item
  })

  // COUNT(*) FILTER (WHERE ...) conta só as linhas que atendem à condição
  const equipamentos = await db.get(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'operando') AS operando,
       COUNT(*) FILTER (WHERE status = 'manutencao') AS manutencao,
       COUNT(*) FILTER (WHERE status = 'parado') AS parado,
       COUNT(*) FILTER (WHERE proxima_manutencao < hoje_local()) AS atrasadas,
       COUNT(*) AS total
     FROM equipamentos`,
  )

  const proximasManutencoes = await db.all(
    `SELECT e.id, e.codigo, e.nome, e.proxima_manutencao, e.status, u.nome AS unidade_nome
     FROM equipamentos e LEFT JOIN unidades u ON u.id = e.unidade_id
     WHERE e.proxima_manutencao IS NOT NULL
     ORDER BY e.proxima_manutencao LIMIT 6`,
  )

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

async function resumoPessoas() {
  const porStatus = Object.fromEntries(
    (await db.all('SELECT status, COUNT(*) AS total FROM funcionarios GROUP BY status')).map((l) => [l.status, l.total]),
  )
  const { folha } = await db.get(`SELECT COALESCE(SUM(salario), 0) AS folha FROM funcionarios WHERE status <> 'desligado'`)
  const porSetor = await db.all(
    `SELECT setor, COUNT(*) AS total FROM funcionarios WHERE status <> 'desligado' GROUP BY setor ORDER BY total DESC`,
  )
  // Apelido com maiúscula precisa de aspas no PostgreSQL ("naoLidas"); sem aspas viraria "naolidas"
  const { naoLidas } = await db.get('SELECT COUNT(*) AS "naoLidas" FROM contatos WHERE lido = 0')
  const { abertas } = await db.get('SELECT COUNT(*) AS abertas FROM vagas WHERE ativa = 1')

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

// Início da semana (segunda-feira) em Brasília
const SEMANA_ATUAL = `date_trunc('week', now() AT TIME ZONE 'America/Sao_Paulo')`

/** O que chegou pelo site: pendências e quantidade por semana (últimas 8 semanas). */
async function resumoSite(papel) {
  const veContatos = podeAcessar(papel, 'contatos')
  const veCandidaturas = podeAcessar(papel, 'candidaturas')
  const veDenuncias = podeAcessar(papel, 'denuncias')

  // generate_series cria a lista das 8 semanas, mesmo as que não tiveram nada.
  // contatos.criado_em está em UTC e candidaturas.criado_em em Brasília: por isso a conversão só no primeiro.
  const semanas = await db.all(
    `SELECT to_char(s.inicio, 'YYYY-MM-DD') AS semana,
       (SELECT COUNT(*)::int FROM contatos c
         WHERE (c.criado_em::timestamp AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo' >= s.inicio
           AND (c.criado_em::timestamp AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo' < s.inicio + interval '1 week') AS mensagens,
       (SELECT COUNT(*)::int FROM candidaturas ca
         WHERE ca.criado_em::timestamp >= s.inicio AND ca.criado_em::timestamp < s.inicio + interval '1 week') AS candidaturas
     FROM generate_series(${SEMANA_ATUAL} - interval '7 weeks', ${SEMANA_ATUAL}, interval '1 week') AS s(inicio)
     ORDER BY s.inicio`,
  )

  const contar = async (sql) => (await db.get(`SELECT COUNT(*)::int AS total FROM ${sql}`)).total

  return {
    // Cada número só vai para quem pode ver o módulo (denúncias: só o admin)
    semanas: semanas.map((s) => ({
      semana: s.semana,
      ...(veContatos && { mensagens: s.mensagens }),
      ...(veCandidaturas && { candidaturas: s.candidaturas }),
    })),
    mensagensNaoLidas: veContatos ? await contar('contatos WHERE lido = 0') : null,
    candidaturasNovas: veCandidaturas ? await contar(`candidaturas WHERE status = 'enviada'`) : null,
    denunciasAbertas: veDenuncias ? await contar(`denuncias WHERE status IN ('recebida', 'em_analise')`) : null,
  }
}

/** Monta o dashboard com apenas as seções que o papel do usuário pode ver. */
export async function montarDashboard(papel) {
  const meses = ultimosMeses(13)
  const veSite = podeAcessar(papel, 'contatos') || podeAcessar(papel, 'candidaturas')
  return {
    meses,
    financeiro: podeAcessar(papel, 'financeiro') ? await resumoFinanceiro(meses) : null,
    operacoes: podeAcessar(papel, 'producao') ? await resumoOperacoes(meses) : null,
    pessoas: podeAcessar(papel, 'funcionarios') ? await resumoPessoas() : null,
    site: veSite ? await resumoSite(papel) : null,
  }
}
