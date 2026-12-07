import { Router } from 'express'
import { z } from 'zod'
import { STATUS_EQUIPAMENTO, TIPOS_EQUIPAMENTO } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { hojeISO, somarDias } from '../../utils/dates.js'
import { notFoundError } from '../../utils/httpError.js'
import { createRepository } from '../../utils/repository.js'
import { dataISO, idParams, unidadeOpcional } from '../../utils/schemas.js'

const router = Router()
const repo = createRepository('equipamentos', [
  'codigo', 'nome', 'tipo', 'fabricante', 'ano', 'unidade_id', 'status', 'horimetro', 'ultima_manutencao', 'proxima_manutencao',
])

const INTERVALO_MANUTENCAO_DIAS = 90

const equipamentoSchema = z.object({
  codigo: z.string().trim().toUpperCase().regex(/^[A-Z]{2,5}-\d{2,4}$/, 'Use o formato ABC-01'),
  nome: z.string().trim().min(3).max(100),
  tipo: z.enum(TIPOS_EQUIPAMENTO, { error: 'Tipo inválido' }),
  fabricante: z.string().trim().max(60).nullable().optional(),
  ano: z.number().int().min(1980).max(new Date().getFullYear() + 1).nullable().optional(),
  unidade_id: unidadeOpcional,
  status: z.enum(Object.keys(STATUS_EQUIPAMENTO)),
  horimetro: z.number().nonnegative().default(0),
  ultima_manutencao: dataISO.nullable().optional(),
  proxima_manutencao: dataISO.nullable().optional(),
})

// "situacao" calculada: atrasada, próxima (até 15 dias) ou em dia
const SELECT = `SELECT e.*, u.nome AS unidade_nome,
    CASE
      WHEN e.proxima_manutencao IS NULL THEN 'sem_plano'
      WHEN e.proxima_manutencao < date('now', 'localtime') THEN 'atrasada'
      WHEN e.proxima_manutencao <= date('now', 'localtime', '+15 days') THEN 'proxima'
      ELSE 'em_dia'
    END AS situacao_manutencao
  FROM equipamentos e LEFT JOIN unidades u ON u.id = e.unidade_id`

const buscar = (id) => {
  const e = db.prepare(`${SELECT} WHERE e.id = ?`).get(id)
  if (!e) throw notFoundError('Equipamento')
  return e
}

router.get('/', (_req, res) => {
  res.json(db.prepare(`${SELECT} ORDER BY e.codigo`).all())
})

router.post('/', validate({ body: equipamentoSchema }), (req, res) => {
  const id = repo.insert(req.valid.body)
  res.status(201).json(buscar(id))
})

router.put('/:id', validate({ params: idParams, body: equipamentoSchema }), (req, res) => {
  buscar(req.valid.params.id)
  repo.update(req.valid.params.id, req.valid.body)
  res.json(buscar(req.valid.params.id))
})

// Registra uma manutenção concluída hoje e agenda a próxima
router.post('/:id/manutencao', validate({ params: idParams }), (req, res) => {
  const { id } = req.valid.params
  buscar(id)
  const hoje = hojeISO()
  db.prepare(
    `UPDATE equipamentos SET status = 'operando', ultima_manutencao = ?, proxima_manutencao = ? WHERE id = ?`,
  ).run(hoje, somarDias(hoje, INTERVALO_MANUTENCAO_DIAS), id)
  res.json(buscar(id))
})

router.delete('/:id', validate({ params: idParams }), (req, res) => {
  if (!repo.remove(req.valid.params.id)) throw notFoundError('Equipamento')
  res.status(204).end()
})

export default router
