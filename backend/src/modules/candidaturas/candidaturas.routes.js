import { Router } from 'express'
import { z } from 'zod'
import { STATUS_CANDIDATURA } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { notFoundError } from '../../utils/httpError.js'
import { enviarPdf } from '../../utils/pdf.js'
import { idParams } from '../../utils/schemas.js'

// Candidaturas feitas na área do candidato do site (painel: RH e admin)
const router = Router()

const SELECT = `SELECT ca.id, ca.status, ca.mensagem, ca.criado_em, ca.atualizado_em,
    ca.vaga_id, v.titulo AS vaga_titulo, v.escolaridade AS vaga_escolaridade,
    c.id AS conta_id, c.nome, c.email, c.telefone, c.cidade, c.uf, c.escolaridade, c.formacao,
    c.area_interesse, c.linkedin, c.resumo,
    cv.nome_arquivo AS curriculo_nome, cv.tamanho AS curriculo_tamanho
  FROM candidaturas ca
  JOIN contas c ON c.id = ca.conta_id
  JOIN vagas v ON v.id = ca.vaga_id
  LEFT JOIN curriculos cv ON cv.conta_id = ca.conta_id`

const filtros = z.object({
  vaga_id: z.coerce.number().int().positive().optional(),
  status: z.enum(Object.keys(STATUS_CANDIDATURA)).optional(),
})

router.get('/', validate({ query: filtros }), async (req, res) => {
  const { vaga_id, status } = req.valid.query
  const where = []
  if (vaga_id) where.push('ca.vaga_id = :vaga_id')
  if (status) where.push('ca.status = :status')
  res.json(
    await db.all(
      `${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ca.criado_em DESC`,
      { ...(vaga_id && { vaga_id }), ...(status && { status }) },
    ),
  )
})

router.patch(
  '/:id',
  validate({ params: idParams, body: z.object({ status: z.enum(Object.keys(STATUS_CANDIDATURA)) }) }),
  async (req, res) => {
    const { changes } = await db.run(
      'UPDATE candidaturas SET status = ?, atualizado_em = agora_local() WHERE id = ?',
      req.valid.body.status, req.valid.params.id,
    )
    if (!changes) throw notFoundError('Candidatura')
    res.json(await db.get(`${SELECT} WHERE ca.id = ?`, req.valid.params.id))
  },
)

router.get('/:id/curriculo', validate({ params: idParams }), async (req, res) => {
  const cv = await db.get(
    'SELECT cv.nome_arquivo, cv.dados FROM candidaturas ca JOIN curriculos cv ON cv.conta_id = ca.conta_id WHERE ca.id = ?',
    req.valid.params.id,
  )
  if (!cv) throw notFoundError('Currículo')
  enviarPdf(res, cv)
})

export default router
