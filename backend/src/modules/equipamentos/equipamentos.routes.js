import { Router } from 'express'
import { z } from 'zod'
import { STATUS_EQUIPAMENTO, TIPOS_EQUIPAMENTO } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { dataBR, registrarAtividade } from '../../utils/atividades.js'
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
      WHEN e.proxima_manutencao < hoje_local() THEN 'atrasada'
      WHEN e.proxima_manutencao <= hoje_local(15) THEN 'proxima'
      ELSE 'em_dia'
    END AS situacao_manutencao
  FROM equipamentos e LEFT JOIN unidades u ON u.id = e.unidade_id`

// Histórico de atividades: "ESC-01 (Escavadeira hidráulica)"
const nomeDe = (e) => `${e.codigo} (${e.nome})`
const registrar = (req, acao, e, descricao) =>
  registrarAtividade(req, { modulo: 'equipamentos', acao, descricao, itemId: e.id })

const buscar = async (id) => {
  const e = await db.get(`${SELECT} WHERE e.id = ?`, id)
  if (!e) throw notFoundError('Equipamento')
  return e
}

router.get('/', async (_req, res) => {
  res.json(await db.all(`${SELECT} ORDER BY e.codigo`))
})

router.post('/', validate({ body: equipamentoSchema }), async (req, res) => {
  const id = await repo.insert(req.valid.body)
  const criado = await buscar(id)
  await registrar(req, 'criou', criado, `Cadastrou o equipamento ${nomeDe(criado)}`)
  res.status(201).json(criado)
})

router.put('/:id', validate({ params: idParams, body: equipamentoSchema }), async (req, res) => {
  await buscar(req.valid.params.id)
  await repo.update(req.valid.params.id, req.valid.body)
  const salvo = await buscar(req.valid.params.id)
  await registrar(req, 'editou', salvo, `Editou o equipamento ${nomeDe(salvo)}`)
  res.json(salvo)
})

// Registra uma manutenção concluída hoje e agenda a próxima
router.post('/:id/manutencao', validate({ params: idParams }), async (req, res) => {
  const { id } = req.valid.params
  await buscar(id)
  const hoje = hojeISO()
  await db.run(
    `UPDATE equipamentos SET status = 'operando', ultima_manutencao = ?, proxima_manutencao = ? WHERE id = ?`,
    hoje, somarDias(hoje, INTERVALO_MANUTENCAO_DIAS), id,
  )
  const salvo = await buscar(id)
  await registrar(req, 'manutencao', salvo,
    `Registrou manutenção do equipamento ${nomeDe(salvo)}; próxima em ${dataBR(salvo.proxima_manutencao)}`)
  res.json(salvo)
})

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const atual = await buscar(req.valid.params.id) // guarda o nome antes de apagar, para o histórico
  await repo.remove(atual.id)
  await registrar(req, 'excluiu', atual, `Excluiu o equipamento ${nomeDe(atual)}`)
  res.status(204).end()
})

export default router
