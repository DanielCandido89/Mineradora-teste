import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
import { notFoundError } from '../../utils/httpError.js'
import { idParams } from '../../utils/schemas.js'

// Mensagens enviadas pelo formulário do site institucional
const router = Router()

const SELECT = `SELECT c.*, v.titulo AS vaga_titulo
  FROM contatos c LEFT JOIN vagas v ON v.id = c.vaga_id`

router.get('/', async (_req, res) => {
  res.json(await db.all(`${SELECT} ORDER BY c.criado_em DESC`))
})

router.patch('/:id/lido', validate({ params: idParams, body: z.object({ lido: z.boolean() }) }), async (req, res) => {
  const { changes } = await db.run('UPDATE contatos SET lido = ? WHERE id = ?', req.valid.body.lido ? 1 : 0, req.valid.params.id)
  if (!changes) throw notFoundError('Mensagem')
  res.json(await db.get(`${SELECT} WHERE c.id = ?`, req.valid.params.id))
})

// Marcar como lida/não lida não entra no histórico: abrir uma mensagem já marca, e isso encheria a lista
router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const { id } = req.valid.params
  const mensagem = await db.get('SELECT nome, assunto FROM contatos WHERE id = ?', id)
  if (!mensagem) throw notFoundError('Mensagem')
  await db.run('DELETE FROM contatos WHERE id = ?', id)
  await registrarAtividade(req, {
    modulo: 'contatos', acao: 'excluiu', itemId: id,
    descricao: `Excluiu a mensagem de ${mensagem.nome} (${mensagem.assunto})`,
  })
  res.status(204).end()
})

export default router
