import { Router } from 'express'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { brl, dataBR, registrarAtividade } from '../../utils/atividades.js'
import { enviarCsv, toCsv } from '../../utils/csv.js'
import { notFoundError } from '../../utils/httpError.js'
import { createRepository } from '../../utils/repository.js'
import { idParams } from '../../utils/schemas.js'
import { filtroLancamentos, lancamentoSchema } from './financeiro.schemas.js'

const router = Router()
const repo = createRepository('lancamentos', ['tipo', 'descricao', 'categoria', 'valor', 'data', 'unidade_id', 'criado_por'])

const SELECT = `SELECT l.*, u.nome AS unidade_nome, us.nome AS criado_por_nome
  FROM lancamentos l
  LEFT JOIN unidades u ON u.id = l.unidade_id
  LEFT JOIN usuarios us ON us.id = l.criado_por`

/** Monta o WHERE a partir dos filtros da URL, sempre com parâmetros (nunca concatenando valores). */
function montarFiltro(f) {
  const condicoes = []
  const params = {}
  if (f.inicio) { condicoes.push('l.data >= :inicio'); params.inicio = f.inicio }
  if (f.fim) { condicoes.push('l.data <= :fim'); params.fim = f.fim }
  if (f.tipo) { condicoes.push('l.tipo = :tipo'); params.tipo = f.tipo }
  if (f.categoria) { condicoes.push('l.categoria = :categoria'); params.categoria = f.categoria }
  if (f.unidade_id) { condicoes.push('l.unidade_id = :unidade_id'); params.unidade_id = f.unidade_id }
  // ILIKE: como o LIKE, mas sem diferenciar maiúsculas de minúsculas (no PostgreSQL o LIKE diferencia)
  if (f.busca) { condicoes.push('l.descricao ILIKE :busca'); params.busca = `%${f.busca}%` }
  return { where: condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '', params }
}

// Histórico de atividades: 'despesa "Diesel" de R$ 1.200,00 (04/12/2026)'
const nomeDe = (l) => `${l.tipo} "${l.descricao}" de ${brl(l.valor)} (${dataBR(l.data)})`
const registrar = (req, acao, l, descricao) =>
  registrarAtividade(req, { modulo: 'financeiro', acao, descricao, itemId: l.id })

const buscar = async (id) => {
  const l = await db.get(`${SELECT} WHERE l.id = ?`, id)
  if (!l) throw notFoundError('Lançamento')
  return l
}

router.get('/', validate({ query: filtroLancamentos }), async (req, res) => {
  const { where, params } = montarFiltro(req.valid.query)
  const itens = await db.all(`${SELECT} ${where} ORDER BY l.data DESC, l.id DESC`, params)
  const totais = await db.get(
    `SELECT
       COALESCE(SUM(CASE WHEN l.tipo = 'receita' THEN l.valor END), 0) AS receitas,
       COALESCE(SUM(CASE WHEN l.tipo = 'despesa' THEN l.valor END), 0) AS despesas
     FROM lancamentos l ${where}`,
    params,
  )
  res.json({ itens, totais: { ...totais, saldo: totais.receitas - totais.despesas } })
})

router.get('/export.csv', validate({ query: filtroLancamentos }), async (req, res) => {
  const { where, params } = montarFiltro(req.valid.query)
  const linhas = await db.all(`${SELECT} ${where} ORDER BY l.data, l.id`, params)
  const csv = toCsv(linhas, [
    { chave: 'data', titulo: 'Data' },
    { chave: 'tipo', titulo: 'Tipo', formato: (v) => (v === 'receita' ? 'Receita' : 'Despesa') },
    { chave: 'categoria', titulo: 'Categoria' },
    { chave: 'descricao', titulo: 'Descrição' },
    { chave: 'unidade_nome', titulo: 'Unidade' },
    { chave: 'valor', titulo: 'Valor (R$)', formato: (v, l) => (l.tipo === 'despesa' ? -v : v) },
  ])
  enviarCsv(res, 'lancamentos.csv', csv)
})

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await buscar(req.valid.params.id))
})

router.post('/', validate({ body: lancamentoSchema }), async (req, res) => {
  const id = await repo.insert({ ...req.valid.body, criado_por: req.user.sub })
  const criado = await buscar(id)
  await registrar(req, 'criou', criado, `Lançou ${nomeDe(criado)}`)
  res.status(201).json(criado)
})

router.put('/:id', validate({ params: idParams, body: lancamentoSchema }), async (req, res) => {
  const atual = await buscar(req.valid.params.id)
  await repo.update(atual.id, { ...req.valid.body, criado_por: atual.criado_por })
  const salvo = await buscar(atual.id)
  // Valor é o que mais importa conferir numa auditoria: mostra o antes quando ele muda
  const mudouValor = atual.valor !== salvo.valor ? `; antes era ${brl(atual.valor)}` : ''
  await registrar(req, 'editou', salvo, `Editou o lançamento ${nomeDe(salvo)}${mudouValor}`)
  res.json(salvo)
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const atual = await buscar(req.valid.params.id) // guarda os dados antes de apagar, para o histórico
  await repo.remove(atual.id)
  await registrar(req, 'excluiu', atual, `Excluiu o lançamento ${nomeDe(atual)}`)
  res.status(204).end()
})

export default router
