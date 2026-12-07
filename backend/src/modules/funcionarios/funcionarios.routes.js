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

const buscar = (id) => {
  const f = db.prepare(`${SELECT} WHERE f.id = ?`).get(id)
  if (!f) throw notFoundError('Funcionário')
  return f
}

// Próxima matrícula no formato SA00001
const proximaMatricula = () => {
  const { ultimo } = db.prepare('SELECT IFNULL(MAX(id), 0) AS ultimo FROM funcionarios').get()
  return `SA${String(ultimo + 1).padStart(5, '0')}`
}

router.get('/', (_req, res) => {
  res.json(db.prepare(`${SELECT} ORDER BY f.nome`).all())
})

router.get('/export.csv', (_req, res) => {
  const linhas = db.prepare(`${SELECT} ORDER BY f.nome`).all()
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

router.get('/:id', validate({ params: idParams }), (req, res) => {
  res.json(buscar(req.valid.params.id))
})

router.post('/', validate({ body: funcionarioSchema }), (req, res) => {
  const id = repo.insert({ ...req.valid.body, matricula: proximaMatricula() })
  res.status(201).json(buscar(id))
})

router.put('/:id', validate({ params: idParams, body: funcionarioSchema }), (req, res) => {
  const atual = buscar(req.valid.params.id)
  repo.update(atual.id, { ...req.valid.body, matricula: atual.matricula })
  res.json(buscar(atual.id))
})

router.delete('/:id', validate({ params: idParams }), (req, res) => {
  if (!repo.remove(req.valid.params.id)) throw notFoundError('Funcionário')
  res.status(204).end()
})

export default router
