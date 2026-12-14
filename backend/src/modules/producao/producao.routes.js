import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { hojeISO, somarDias } from '../../utils/dates.js'
import { notFoundError } from '../../utils/httpError.js'
import { createRepository } from '../../utils/repository.js'
import { dataISO, filtroPeriodo, idParams } from '../../utils/schemas.js'

const router = Router()
const repo = createRepository('producao', ['data', 'unidade_id', 'toneladas', 'teor', 'observacao'])

const producaoSchema = z.object({
  data: dataISO,
  unidade_id: z.number({ error: 'Escolha a unidade' }).int().positive(),
  toneladas: z.number({ error: 'Informe as toneladas' }).nonnegative().max(200_000, 'Valor muito alto para um dia'),
  teor: z.number().nonnegative().max(100).nullable().optional(),
  observacao: z.string().trim().max(300).nullable().optional(),
})

const SELECT = `SELECT p.*, u.nome AS unidade_nome, u.minerio
  FROM producao p JOIN unidades u ON u.id = p.unidade_id`

const buscar = async (id) => {
  const p = await db.get(`${SELECT} WHERE p.id = ?`, id)
  if (!p) throw notFoundError('Registro de produção')
  return p
}

// Lista registros diários. Sem filtro, mostra os últimos 30 dias.
router.get('/', validate({ query: filtroPeriodo }), async (req, res) => {
  const { inicio = somarDias(hojeISO(), -29), fim = hojeISO(), unidade_id } = req.valid.query
  const params = { inicio, fim }
  let where = 'WHERE p.data BETWEEN :inicio AND :fim'
  if (unidade_id) {
    where += ' AND p.unidade_id = :unidade_id'
    params.unidade_id = unidade_id
  }
  res.json(await db.all(`${SELECT} ${where} ORDER BY p.data DESC, u.id`, params))
})

// Totais por mês e unidade (últimos 12 meses) — usado nos gráficos
router.get('/mensal', async (_req, res) => {
  // substr(data, 1, 7) pega o "AAAA-MM" da data. ROUND com 2 casas exige o tipo numeric no PostgreSQL.
  const linhas = await db.all(
    `SELECT substr(p.data, 1, 7) AS mes, u.id AS unidade_id, u.nome AS unidade_nome, u.minerio,
            SUM(p.toneladas) AS toneladas, ROUND(AVG(p.teor)::numeric, 2) AS teor_medio
     FROM producao p JOIN unidades u ON u.id = p.unidade_id
     WHERE p.data >= inicio_do_mes(-12)
     GROUP BY mes, u.id ORDER BY mes, u.id`,
  )
  res.json(linhas)
})

router.post('/', validate({ body: producaoSchema }), async (req, res) => {
  const id = await repo.insert(req.valid.body)
  res.status(201).json(await buscar(id))
})

router.put('/:id', validate({ params: idParams, body: producaoSchema }), async (req, res) => {
  await buscar(req.valid.params.id)
  await repo.update(req.valid.params.id, req.valid.body)
  res.json(await buscar(req.valid.params.id))
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  if (!(await repo.remove(req.valid.params.id))) throw notFoundError('Registro de produção')
  res.status(204).end()
})

export default router
