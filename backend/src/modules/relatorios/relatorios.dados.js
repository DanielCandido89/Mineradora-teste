import { db } from '../../database/connection.js'
import { podeAcessar } from '../../middlewares/auth.js'

/*
 * Busca os números do relatório mensal. Cada seção só é montada para quem pode ver o módulo
 * (igual ao dashboard): o perfil Financeiro não recebe produção, e Operações não recebe dinheiro.
 */

const pad = (n) => String(n).padStart(2, '0')

/** Soma meses a um 'AAAA-MM': somarMeses('2026-01', -1) -> '2025-12' */
export function somarMeses(mes, qtd) {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(a, m - 1 + qtd, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** 'AAAA-MM' do mês atual */
export const mesAtual = () => {
  const hoje = new Date()
  return `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}`
}

/** Os 6 meses que terminam em "mes" (para os gráficos), do mais antigo ao mais novo */
const seisMeses = (mes) => Array.from({ length: 6 }, (_, i) => somarMeses(mes, i - 5))

const variacao = (atual, anterior) => (anterior ? (atual - anterior) / anterior : null)

async function financeiro(mes) {
  const meses = seisMeses(mes)
  // Datas ficam como texto 'AAAA-MM-DD': comparar texto funciona porque a ordem é a mesma
  const periodo = { inicio: `${meses[0]}-01`, fim: `${somarMeses(mes, 1)}-01` }

  const linhas = await db.all(
    `SELECT substr(data, 1, 7) AS mes,
       SUM(CASE WHEN tipo = 'receita' THEN valor ELSE 0 END) AS receitas,
       SUM(CASE WHEN tipo = 'despesa' THEN valor ELSE 0 END) AS despesas,
       COUNT(*) AS lancamentos
     FROM lancamentos WHERE data >= :inicio AND data < :fim
     GROUP BY mes`,
    periodo,
  )
  const serie = meses.map((m) => {
    const { receitas = 0, despesas = 0, lancamentos = 0 } = linhas.find((l) => l.mes === m) ?? {}
    return { mes: m, receitas, despesas, resultado: receitas - despesas, lancamentos }
  })
  const atual = serie.at(-1)
  const anterior = serie.at(-2)

  const doMes = { inicio: `${mes}-01`, fim: periodo.fim }
  const categorias = await db.all(
    `SELECT tipo, categoria, SUM(valor) AS valor, COUNT(*) AS qtd
     FROM lancamentos WHERE data >= :inicio AND data < :fim
     GROUP BY tipo, categoria ORDER BY tipo DESC, valor DESC`,
    doMes,
  )

  // Lançamentos sem unidade são da administração central
  const porUnidade = await db.all(
    `SELECT COALESCE(u.nome, 'Administração central') AS unidade,
       SUM(CASE WHEN l.tipo = 'receita' THEN l.valor ELSE 0 END) AS receitas,
       SUM(CASE WHEN l.tipo = 'despesa' THEN l.valor ELSE 0 END) AS despesas
     FROM lancamentos l LEFT JOIN unidades u ON u.id = l.unidade_id
     WHERE l.data >= :inicio AND l.data < :fim
     GROUP BY u.id, u.nome ORDER BY u.id NULLS LAST`,
    doMes,
  )

  const maioresDespesas = await db.all(
    `SELECT l.data, l.descricao, l.categoria, l.valor, COALESCE(u.nome, 'Administração central') AS unidade
     FROM lancamentos l LEFT JOIN unidades u ON u.id = l.unidade_id
     WHERE l.tipo = 'despesa' AND l.data >= :inicio AND l.data < :fim
     ORDER BY l.valor DESC LIMIT 5`,
    doMes,
  )

  return {
    serie,
    atual: {
      ...atual,
      margem: atual.receitas ? atual.resultado / atual.receitas : null,
      variacaoReceitas: variacao(atual.receitas, anterior.receitas),
      variacaoDespesas: variacao(atual.despesas, anterior.despesas),
    },
    anterior,
    receitasPorCategoria: categorias.filter((c) => c.tipo === 'receita'),
    despesasPorCategoria: categorias.filter((c) => c.tipo === 'despesa'),
    porUnidade: porUnidade.map((u) => ({ ...u, resultado: u.receitas - u.despesas })),
    maioresDespesas,
  }
}

async function producao(mes) {
  const meses = seisMeses(mes)
  const unidades = await db.all('SELECT id, nome, minerio FROM unidades ORDER BY id')

  const linhas = await db.all(
    `SELECT substr(data, 1, 7) AS mes, unidade_id,
       SUM(toneladas) AS toneladas, ROUND(AVG(teor)::numeric, 2) AS teor, COUNT(DISTINCT data) AS dias
     FROM producao WHERE data >= :inicio AND data < :fim
     GROUP BY mes, unidade_id`,
    { inicio: `${meses[0]}-01`, fim: `${somarMeses(mes, 1)}-01` },
  )
  const de = (m, unidadeId) => linhas.find((l) => l.mes === m && l.unidade_id === unidadeId)

  const serie = meses.map((m) => ({
    mes: m,
    total: linhas.filter((l) => l.mes === m).reduce((s, l) => s + l.toneladas, 0),
  }))
  const anteriorMes = somarMeses(mes, -1)

  const porUnidade = unidades.map((u) => {
    const atual = de(mes, u.id)
    const antes = de(anteriorMes, u.id)
    return {
      unidade: u.nome,
      minerio: u.minerio,
      toneladas: atual?.toneladas ?? 0,
      teor: atual?.teor ?? null,
      dias: atual?.dias ?? 0,
      variacao: variacao(atual?.toneladas ?? 0, antes?.toneladas ?? 0),
    }
  })

  // Equipamentos: a situação é a de HOJE (o banco não guarda o histórico de status)
  const equipamentos = await db.get(
    `SELECT
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'operando') AS operando,
       COUNT(*) FILTER (WHERE status = 'manutencao') AS manutencao,
       COUNT(*) FILTER (WHERE status = 'parado') AS parado,
       COUNT(*) FILTER (WHERE proxima_manutencao < hoje_local()) AS atrasadas,
       COUNT(*) FILTER (WHERE substr(ultima_manutencao, 1, 7) = :mes) AS manutencoes_no_mes
     FROM equipamentos`,
    { mes },
  )

  return {
    serie,
    atual: { toneladas: serie.at(-1).total, variacao: variacao(serie.at(-1).total, serie.at(-2).total) },
    porUnidade,
    equipamentos,
  }
}

/** Junta as seções que o perfil pode ver. */
export async function dadosDoRelatorio(mes, papel) {
  return {
    mes,
    parcial: mes === mesAtual(), // o mês atual ainda não terminou
    financeiro: podeAcessar(papel, 'financeiro') ? await financeiro(mes) : null,
    producao: podeAcessar(papel, 'producao') ? await producao(mes) : null,
  }
}
