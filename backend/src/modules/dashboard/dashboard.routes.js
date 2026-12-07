import { Router } from 'express'
import { montarDashboard } from './dashboard.service.js'

const router = Router()

router.get('/', (req, res) => {
  res.json(montarDashboard(req.user.papel))
})

export default router
