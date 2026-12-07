import { Router } from 'express'
import { db } from '../../database/connection.js'

const router = Router()

// Lista as unidades com alguns totais úteis para os selects e cards do painel
router.get('/', (_req, res) => {
  const unidades = db
    .prepare(
      `SELECT u.*,
         (SELECT COUNT(*) FROM funcionarios f WHERE f.unidade_id = u.id AND f.status <> 'desligado') AS funcionarios,
         (SELECT COUNT(*) FROM equipamentos e WHERE e.unidade_id = u.id) AS equipamentos
       FROM unidades u ORDER BY u.id`,
    )
    .all()
  res.json(unidades)
})

export default router
