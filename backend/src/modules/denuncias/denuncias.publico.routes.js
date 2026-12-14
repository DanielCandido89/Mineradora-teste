import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../../config/env.js'
import { db } from '../../database/connection.js'
import { contaOpcional } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import { HttpError } from '../../utils/httpError.js'
import { novaDenunciaSchema, protocoloParams } from './denuncias.schemas.js'
import { registrarDenuncia } from './denuncias.service.js'

// Rotas abertas do canal de denúncias (usadas pelo site)
const router = Router()

const limitar = (limit, minutos) =>
  rateLimit({
    windowMs: minutos * 60 * 1000,
    limit,
    skip: () => env.isTest,
    message: { erro: 'Muitas tentativas seguidas. Aguarde alguns minutos.' },
  })

router.post('/', limitar(5, 60), contaOpcional, validate({ body: novaDenunciaSchema }), async (req, res) => {
  const dados = req.valid.body
  if (dados.unidade_id && !(await db.get('SELECT 1 FROM unidades WHERE id = ?', dados.unidade_id))) {
    throw new HttpError(400, 'Unidade inválida')
  }
  // Com login e identificada: liga a denúncia à conta (aparece no histórico da pessoa).
  // Anônima NUNCA é ligada à conta, mesmo com login, para não quebrar o anonimato.
  const protocolo = await registrarDenuncia(dados, dados.anonimo ? null : (req.contaId ?? null))
  res.status(201).json({
    protocolo,
    mensagem: 'Denúncia registrada. Guarde o protocolo: é com ele que você acompanha o andamento.',
  })
})

// Consulta pelo protocolo: devolve só o andamento, nunca o conteúdo ou dados pessoais
router.get('/:protocolo', limitar(30, 15), validate({ params: protocoloParams }), async (req, res) => {
  const d = await db.get(
    'SELECT protocolo, categoria, status, resposta, criado_em, atualizado_em FROM denuncias WHERE protocolo = ?',
    req.valid.params.protocolo,
  )
  if (!d) throw new HttpError(404, 'Protocolo não encontrado. Confira se digitou corretamente.')
  res.json(d)
})

export default router
