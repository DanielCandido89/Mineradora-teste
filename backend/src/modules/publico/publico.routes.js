import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { ASSUNTOS_CONTATO } from '@serra-alta/shared'
import { env } from '../../config/env.js'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { HttpError, notFoundError } from '../../utils/httpError.js'
import { idParams } from '../../utils/schemas.js'

// Rotas abertas, consumidas pelo site institucional (sem login)
const router = Router()

const SELECT_VAGA = `SELECT v.id, v.titulo, v.setor, v.tipo_contrato, v.descricao, v.requisitos, v.escolaridade,
    v.experiencia, v.quantidade, v.criada_em,
    u.nome AS unidade_nome, u.cidade, u.uf
  FROM vagas v LEFT JOIN unidades u ON u.id = v.unidade_id
  WHERE v.ativa = 1`

router.get('/unidades', async (_req, res) => {
  res.json(
    await db.all('SELECT id, nome, cidade, uf, minerio, tipo_lavra, inicio_operacao, capacidade_anual_t, descricao FROM unidades ORDER BY id'),
  )
})

router.get('/vagas', async (_req, res) => {
  res.json(await db.all(`${SELECT_VAGA} ORDER BY v.criada_em DESC`))
})

router.get('/vagas/:id', validate({ params: idParams }), async (req, res) => {
  const vaga = await db.get(`${SELECT_VAGA} AND v.id = ?`, req.valid.params.id)
  if (!vaga) throw notFoundError('Vaga')
  res.json(vaga)
})

// Números "ao vivo" mostrados no site.
// Atenção: no PostgreSQL, apelidos com maiúsculas precisam de aspas ("vagasAbertas"),
// senão viram minúsculas (vagasabertas).
router.get('/indicadores', async (_req, res) => {
  const { producao12m } = await db.get(
    `SELECT COALESCE(SUM(toneladas), 0) AS producao12m FROM producao
     WHERE data >= to_char((now() AT TIME ZONE 'America/Sao_Paulo') - interval '12 months', 'YYYY-MM-DD')`,
  )
  const { vagasAbertas } = await db.get('SELECT COUNT(*) AS "vagasAbertas" FROM vagas WHERE ativa = 1')
  const { unidades } = await db.get('SELECT COUNT(*) AS unidades FROM unidades')
  res.json({ producao12m, vagasAbertas, unidades })
})

const contatoSchema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome').max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  telefone: z.string().trim().max(20).nullable().optional(),
  assunto: z.enum(ASSUNTOS_CONTATO, { error: 'Escolha um assunto' }),
  mensagem: z.string().trim().min(10, 'Escreva pelo menos 10 caracteres').max(3000),
  vaga_id: z.number().int().positive().nullable().optional(),
  // "honeypot": campo invisível no site. Robôs preenchem, pessoas não.
  site: z.string().max(0).optional(),
})

// Máximo de 5 mensagens por hora por IP
const limitarContato = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  skip: () => env.isTest,
  message: { erro: 'Você enviou muitas mensagens. Tente novamente mais tarde.' },
})

router.post('/contato', limitarContato, validate({ body: contatoSchema }), async (req, res) => {
  const { nome, email, telefone = null, assunto, mensagem, vaga_id = null } = req.valid.body
  if (vaga_id && !(await db.get('SELECT 1 FROM vagas WHERE id = ? AND ativa = 1', vaga_id))) {
    throw new HttpError(400, 'Esta vaga não está mais aberta')
  }
  const { id } = await db.get(
    'INSERT INTO contatos (nome, email, telefone, assunto, mensagem, vaga_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
    nome, email, telefone, assunto, mensagem, vaga_id,
  )
  res.status(201).json({ id, mensagem: 'Recebemos sua mensagem! Retornaremos em até 2 dias úteis.' })
})

export default router
