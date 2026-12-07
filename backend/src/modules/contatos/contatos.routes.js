import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { notFoundError } from '../../utils/httpError.js'
import { idParams } from '../../utils/schemas.js'

// Mensagens enviadas pelo formulário do site institucional
const router = Router()

const SELECT = `SELECT c.*, v.titulo AS vaga_titulo
  FROM contatos c LEFT JOIN vagas v ON v.id = c.vaga_id`

router.get('/', (_req, res) => {
  res.json(db.prepare(`${SELECT} ORDER BY c.criado_em DESC`).all())
})

router.patch('/:id/lido', validate({ params: idParams, body: z.object({ lido: z.boolean() }) }), (req, res) => {
  const { changes } = db
    .prepare('UPDATE contatos SET lido = ? WHERE id = ?')
    .run(req.valid.body.lido ? 1 : 0, req.valid.params.id)
  if (!changes) throw notFoundError('Mensagem')
  res.json(db.prepare(`${SELECT} WHERE c.id = ?`).get(req.valid.params.id))
})

router.delete('/:id', validate({ params: idParams }), (req, res) => {
  const { changes } = db.prepare('DELETE FROM contatos WHERE id = ?').run(req.valid.params.id)
  if (!changes) throw notFoundError('Mensagem')
  res.status(204).end()
})

export default router
