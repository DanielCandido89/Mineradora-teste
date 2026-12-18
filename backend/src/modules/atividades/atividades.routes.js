import { Router } from 'express'
import { z } from 'zod'
import { MODULOS_ATIVIDADE } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { enviarCsv, toCsv } from '../../utils/csv.js'
import { dataISO } from '../../utils/schemas.js'

// Histórico de atividades do painel (só o admin: ver PERMISSOES em shared).
// Só leitura: não existe rota para editar ou apagar o histórico.
const router = Router()

const LIMITE = 1000 // mostra as 1.000 mais recentes que batem com o filtro

const filtros = z.object({
  usuario_id: z.coerce.number().int().positive().optional(),
  modulo: z.enum(Object.keys(MODULOS_ATIVIDADE)).optional(),
  inicio: dataISO.optional(),
  fim: dataISO.optional(),
  busca: z.string().trim().max(100).optional(),
})

async function listar(f) {
  const condicoes = []
  const params = {}
  if (f.usuario_id) { condicoes.push('usuario_id = :usuario_id'); params.usuario_id = f.usuario_id }
  if (f.modulo) { condicoes.push('modulo = :modulo'); params.modulo = f.modulo }
  // criado_em é "2026-12-17 10:30:00": comparar só os 10 primeiros caracteres compara o dia
  if (f.inicio) { condicoes.push('substr(criado_em, 1, 10) >= :inicio'); params.inicio = f.inicio }
  if (f.fim) { condicoes.push('substr(criado_em, 1, 10) <= :fim'); params.fim = f.fim }
  if (f.busca) { condicoes.push('(descricao ILIKE :busca OR usuario_nome ILIKE :busca)'); params.busca = `%${f.busca}%` }
  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : ''
  return db.all(`SELECT * FROM atividades ${where} ORDER BY id DESC LIMIT ${LIMITE}`, params)
}

router.get('/', validate({ query: filtros }), async (req, res) => {
  res.json(await listar(req.valid.query))
})

router.get('/export.csv', validate({ query: filtros }), async (req, res) => {
  const csv = toCsv(await listar(req.valid.query), [
    { chave: 'criado_em', titulo: 'Data e hora' },
    { chave: 'usuario_nome', titulo: 'Quem' },
    { chave: 'modulo', titulo: 'Módulo', formato: (v) => MODULOS_ATIVIDADE[v] ?? v },
    { chave: 'descricao', titulo: 'O que aconteceu' },
  ])
  enviarCsv(res, 'atividades.csv', csv)
})

export default router
