import { Router } from 'express'
import { STATUS_FUNCIONARIO } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { enviarCsv, toCsv } from '../../utils/csv.js'
import { notFoundError } from '../../utils/httpError.js'
import { createRepository } from '../../utils/repository.js'
import { idParams } from '../../utils/schemas.js'
import { funcionarioSchema } from './funcionarios.schemas.js'

const router = Router()
const repo = createRepository('funcionarios', [
  'matricula', 'nome', 'email', 'cargo', 'setor', 'unidade_id', 'salario', 'admissao', 'turno', 'status',
])

const SELECT = `SELECT f.*, u.nome AS unidade_nome
  FROM funcionarios f LEFT JOIN unidades u ON u.id = f.unidade_id`

const buscar = async (id) => {
  const f = await db.get(`${SELECT} WHERE f.id = ?`, id)
  if (!f) throw notFoundError('Funcionário')
  return f
}

// Próxima matrícula no formato SA00001
const proximaMatricula = async () => {
  const { ultimo } = await db.get('SELECT COALESCE(MAX(id), 0) AS ultimo FROM funcionarios')
  return `SA${String(ultimo + 1).padStart(5, '0')}`
}

router.get('/', async (_req, res) => {
  res.json(await db.all(`${SELECT} ORDER BY f.nome`))
})

router.get('/export.csv', async (_req, res) => {
  const linhas = await db.all(`${SELECT} ORDER BY f.nome`)
  const csv = toCsv(linhas, [
    { chave: 'matricula', titulo: 'Matrícula' },
    { chave: 'nome', titulo: 'Nome' },
    { chave: 'email', titulo: 'E-mail' },
    { chave: 'cargo', titulo: 'Cargo' },
    { chave: 'setor', titulo: 'Setor' },
    { chave: 'unidade_nome', titulo: 'Unidade' },
    { chave: 'turno', titulo: 'Turno' },
    { chave: 'salario', titulo: 'Salário (R$)' },
    { chave: 'admissao', titulo: 'Admissão' },
    { chave: 'status', titulo: 'Status', formato: (v) => STATUS_FUNCIONARIO[v] },
  ])
  enviarCsv(res, 'funcionarios.csv', csv)
})

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await buscar(req.valid.params.id))
})

router.post('/', validate({ body: funcionarioSchema }), async (req, res) => {
  const id = await repo.insert({ ...req.valid.body, matricula: await proximaMatricula() })
  res.status(201).json(await buscar(id))
})

router.put('/:id', validate({ params: idParams, body: funcionarioSchema }), async (req, res) => {
  const atual = await buscar(req.valid.params.id)
  await repo.update(atual.id, { ...req.valid.body, matricula: atual.matricula })
  res.json(await buscar(atual.id))
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  if (!(await repo.remove(req.valid.params.id))) throw notFoundError('Funcionário')
  res.status(204).end()
})

export default router
