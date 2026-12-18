import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { db } from '../../database/connection.js'
import { authenticate } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
import { HttpError } from '../../utils/httpError.js'
import { rotasDeRedefinicao } from '../senha/redefinicao.routes.js'

const router = Router()

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z.string().min(6, 'A senha tem pelo menos 6 caracteres'),
})

// Máximo de 10 tentativas de login a cada 15 minutos por IP
const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: () => env.isTest,
  message: { erro: 'Muitas tentativas de login. Aguarde alguns minutos.' },
})

const publico = (u) => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel })

router.post('/login', limitarLogin, validate({ body: loginSchema }), async (req, res) => {
  const { email, senha } = req.valid.body
  const usuario = await db.get('SELECT * FROM usuarios WHERE email = ?', email)

  // Mesma mensagem para e-mail ou senha errados: não revela quais e-mails existem
  if (!usuario || !bcrypt.compareSync(senha, usuario.senha_hash)) {
    throw new HttpError(401, 'E-mail ou senha incorretos')
  }
  // Só avisa da desativação depois da senha certa (não revela nada a quem está chutando)
  if (!usuario.ativo) throw new HttpError(403, 'Seu acesso foi desativado. Fale com o administrador.')

  const token = jwt.sign({ sub: usuario.id, nome: usuario.nome, papel: usuario.papel }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  })
  await registrarAtividade(req, { modulo: 'acesso', acao: 'entrou', descricao: 'Entrou no painel', usuario })
  res.json({ token, usuario: publico(usuario) })
})

// "Esqueceu a senha?" do painel: POST /api/auth/esqueci-senha e /api/auth/redefinir-senha
router.use(rotasDeRedefinicao('usuario'))

router.get('/me', authenticate, async (req, res) => {
  const usuario = await db.get('SELECT * FROM usuarios WHERE id = ?', req.user.sub)
  if (!usuario) throw new HttpError(401, 'Usuário não existe mais')
  res.json(publico(usuario))
})

export default router
