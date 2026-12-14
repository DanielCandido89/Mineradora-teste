import { Router } from 'express'
import { montarDashboard } from './dashboard.service.js'

const router = Router()

router.get('/', async (req, res) => {
  res.json(await montarDashboard(req.user.papel))
})

export default router
