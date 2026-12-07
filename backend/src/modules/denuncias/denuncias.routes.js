import { Router } from 'express'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { notFoundError } from '../../utils/httpError.js'
import { idParams } from '../../utils/schemas.js'
import { atualizarDenunciaSchema } from './denuncias.schemas.js'

// Gestão das denúncias no painel (somente administração).
// Não existe rota de exclusão: o histórico de denúncias precisa ser preservado.
const router = Router()

const SELECT = `SELECT d.*, u.nome AS unidade_nome
  FROM denuncias d LEFT JOIN unidades u ON u.id = d.unidade_id`

const buscar = (id) => {
  const d = db.prepare(`${SELECT} WHERE d.id = ?`).get(id)
  if (!d) throw notFoundError('Denúncia')
  return d
}

router.get('/', (_req, res) => {
  res.json(
    db
      .prepare(
        `${SELECT} ORDER BY CASE d.status WHEN 'recebida' THEN 0 WHEN 'em_analise' THEN 1 ELSE 2 END, d.criado_em DESC`,
      )
      .all(),
  )
})

router.patch('/:id', validate({ params: idParams, body: atualizarDenunciaSchema }), (req, res) => {
  const { id } = req.valid.params
  buscar(id)
  const { status, resposta = null } = req.valid.body
  db.prepare(`UPDATE denuncias SET status = ?, resposta = ?, atualizado_em = datetime('now', 'localtime') WHERE id = ?`).run(
    status,
    resposta || null,
    id,
  )
  res.json(buscar(id))
})

export default router
