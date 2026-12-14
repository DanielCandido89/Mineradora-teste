import { Router } from 'express'
import { z } from 'zod'
import { ESCOLARIDADES, SETORES, TIPOS_CONTRATO } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { notFoundError } from '../../utils/httpError.js'
import { createRepository } from '../../utils/repository.js'
import { idParams, unidadeOpcional } from '../../utils/schemas.js'

const router = Router()
const repo = createRepository('vagas', ['titulo', 'setor', 'unidade_id', 'tipo_contrato', 'descricao', 'requisitos', 'escolaridade', 'experiencia', 'quantidade', 'ativa'])

const paraInteiro = (v) => (v ? 1 : 0) // a coluna "ativa" guarda 1 (aberta) ou 0 (fechada)

export const vagaSchema = z.object({
  titulo: z.string().trim().min(4, 'Título muito curto').max(100),
  setor: z.enum(SETORES, { error: 'Setor inválido' }),
  unidade_id: unidadeOpcional,
  tipo_contrato: z.enum(TIPOS_CONTRATO, { error: 'Tipo de contrato inválido' }),
  descricao: z.string().trim().min(20, 'Descreva a vaga com pelo menos 20 caracteres').max(2000),
  requisitos: z.string().trim().max(2000).nullable().optional(),
  // Formulário manda '' quando nada foi escolhido: vira null ("não exigida")
  escolaridade: z.preprocess((v) => v || null, z.enum(ESCOLARIDADES, { error: 'Escolaridade inválida' }).nullable()),
  experiencia: z.string().trim().max(200).nullable().optional().transform((v) => v || null),
  quantidade: z.preprocess((v) => v ?? 1, z.number().int().min(1, 'Pelo menos 1 vaga').max(500)),
  ativa: z.boolean().default(true).transform(paraInteiro),
})

const SELECT = `SELECT v.*, u.nome AS unidade_nome, u.cidade, u.uf,
    (SELECT COUNT(*) FROM candidaturas ca WHERE ca.vaga_id = v.id) AS candidaturas,
    (SELECT COUNT(*) FROM contatos c WHERE c.vaga_id = v.id) AS interessados
  FROM vagas v LEFT JOIN unidades u ON u.id = v.unidade_id`

const buscar = async (id) => {
  const v = await db.get(`${SELECT} WHERE v.id = ?`, id)
  if (!v) throw notFoundError('Vaga')
  return v
}

router.get('/', async (_req, res) => {
  res.json(await db.all(`${SELECT} ORDER BY v.ativa DESC, v.criada_em DESC`))
})

router.post('/', validate({ body: vagaSchema }), async (req, res) => {
  const id = await repo.insert(req.valid.body)
  res.status(201).json(await buscar(id))
})

router.put('/:id', validate({ params: idParams, body: vagaSchema }), async (req, res) => {
  await buscar(req.valid.params.id)
  await repo.update(req.valid.params.id, req.valid.body)
  res.json(await buscar(req.valid.params.id))
})

// Abre/fecha a vaga no site sem precisar editar o resto
router.patch('/:id/ativa', validate({ params: idParams, body: z.object({ ativa: z.boolean() }) }), async (req, res) => {
  await buscar(req.valid.params.id)
  await db.run('UPDATE vagas SET ativa = ? WHERE id = ?', paraInteiro(req.valid.body.ativa), req.valid.params.id)
  res.json(await buscar(req.valid.params.id))
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  if (!(await repo.remove(req.valid.params.id))) throw notFoundError('Vaga')
  res.status(204).end()
})

export default router
