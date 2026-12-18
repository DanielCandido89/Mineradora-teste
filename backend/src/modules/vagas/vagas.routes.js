import { Router } from 'express'
import { z } from 'zod'
import { ESCOLARIDADES, SETORES, TIPOS_CONTRATO } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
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

// Histórico de atividades
const registrar = (req, acao, v, descricao) =>
  registrarAtividade(req, { modulo: 'vagas', acao, descricao, itemId: v.id })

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
  const criada = await buscar(id)
  await registrar(req, 'criou', criada, `Criou a vaga "${criada.titulo}"${criada.ativa ? '' : ' (fechada)'}`)
  res.status(201).json(criada)
})

router.put('/:id', validate({ params: idParams, body: vagaSchema }), async (req, res) => {
  const atual = await buscar(req.valid.params.id)
  await repo.update(req.valid.params.id, req.valid.body)
  const salva = await buscar(req.valid.params.id)
  const situacao = atual.ativa !== salva.ativa ? (salva.ativa ? ' e abriu no site' : ' e fechou') : ''
  await registrar(req, 'editou', salva, `Editou a vaga "${salva.titulo}"${situacao}`)
  res.json(salva)
})

// Abre/fecha a vaga no site sem precisar editar o resto
router.patch('/:id/ativa', validate({ params: idParams, body: z.object({ ativa: z.boolean() }) }), async (req, res) => {
  await buscar(req.valid.params.id)
  await db.run('UPDATE vagas SET ativa = ? WHERE id = ?', paraInteiro(req.valid.body.ativa), req.valid.params.id)
  const salva = await buscar(req.valid.params.id)
  await registrar(req, salva.ativa ? 'abriu' : 'fechou', salva,
    salva.ativa ? `Abriu a vaga "${salva.titulo}" no site` : `Fechou a vaga "${salva.titulo}"`)
  res.json(salva)
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const atual = await buscar(req.valid.params.id) // guarda o título antes de apagar, para o histórico
  await repo.remove(atual.id)
  await registrar(req, 'excluiu', atual, `Excluiu a vaga "${atual.titulo}"`)
  res.status(204).end()
})

export default router
