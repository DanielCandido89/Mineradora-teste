import { Router } from 'express'
import { authenticate, authorize } from './middlewares/auth.js'
import atividadesRoutes from './modules/atividades/atividades.routes.js'
import authRoutes from './modules/auth/auth.routes.js'
import candidaturasRoutes from './modules/candidaturas/candidaturas.routes.js'
import contasRoutes from './modules/contas/contas.routes.js'
import contatosRoutes from './modules/contatos/contatos.routes.js'
import dashboardRoutes from './modules/dashboard/dashboard.routes.js'
import denunciasPublicoRoutes from './modules/denuncias/denuncias.publico.routes.js'
import denunciasRoutes from './modules/denuncias/denuncias.routes.js'
import equipamentosRoutes from './modules/equipamentos/equipamentos.routes.js'
import financeiroRoutes from './modules/financeiro/financeiro.routes.js'
import funcionariosRoutes from './modules/funcionarios/funcionarios.routes.js'
import producaoRoutes from './modules/producao/producao.routes.js'
import relatoriosRoutes from './modules/relatorios/relatorios.routes.js'
import publicoRoutes from './modules/publico/publico.routes.js'
import unidadesRoutes from './modules/unidades/unidades.routes.js'
import usuariosRoutes from './modules/usuarios/usuarios.routes.js'
import vagasRoutes from './modules/vagas/vagas.routes.js'

const router = Router()

// ---------- Rotas abertas ----------
router.get('/health', (_req, res) => res.json({ status: 'ok', horario: new Date().toISOString() }))
router.use('/auth', authRoutes)
router.use('/public/denuncias', denunciasPublicoRoutes)
router.use('/public/conta', contasRoutes) // área do candidato: tem login próprio, separado do painel
router.use('/public', publicoRoutes)

// ---------- Daqui para baixo, só com login ----------
router.use(authenticate)
router.use('/dashboard', dashboardRoutes)
router.use('/unidades', unidadesRoutes)
router.use('/funcionarios', authorize('funcionarios'), funcionariosRoutes)
router.use('/lancamentos', authorize('financeiro'), financeiroRoutes)
router.use('/producao', authorize('producao'), producaoRoutes)
router.use('/equipamentos', authorize('equipamentos'), equipamentosRoutes)
router.use('/vagas', authorize('vagas'), vagasRoutes)
router.use('/contatos', authorize('contatos'), contatosRoutes)
router.use('/denuncias', authorize('denuncias'), denunciasRoutes)
router.use('/candidaturas', authorize('candidaturas'), candidaturasRoutes)
router.use('/usuarios', authorize('usuarios'), usuariosRoutes)
router.use('/atividades', authorize('atividades'), atividadesRoutes)
router.use('/relatorios', authorize('relatorios'), relatoriosRoutes)

export default router
