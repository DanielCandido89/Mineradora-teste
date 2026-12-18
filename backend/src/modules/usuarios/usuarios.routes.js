import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { PAPEIS } from '@serra-alta/shared'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
import { enviarEmail } from '../../utils/email.js'
import { HttpError, notFoundError } from '../../utils/httpError.js'
import { emailSchema, idParams } from '../../utils/schemas.js'
import { criarLinkDeSenha } from '../senha/redefinicao.routes.js'

/*
 * Usuários do painel (só o admin acessa: ver PERMISSOES em shared).
 *
 * - Criar: o admin informa nome, e-mail e perfil. A pessoa recebe um convite por e-mail
 *   com um link para criar a PRÓPRIA senha (o admin nunca fica sabendo a senha de ninguém).
 * - Ninguém é apagado: quem sai da empresa é DESATIVADO. Assim o histórico continua
 *   (ex.: "lançado por" no financeiro) e a pessoa perde o acesso na hora.
 * - O admin não pode tirar o próprio acesso de admin nem se desativar: o painel nunca fica sem administrador.
 */
const router = Router()

const CONVITE_HORAS = 48
const SELECT = 'SELECT id, nome, email, papel, ativo, criado_em FROM usuarios'

const papel = z.enum(Object.keys(PAPEIS), { error: 'Escolha um perfil' })
const novoSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo').max(100),
  email: emailSchema,
  papel,
})
const edicaoSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo').max(100),
  papel,
  ativo: z.boolean(),
})

/** Manda o convite com o link para a pessoa criar a senha. */
async function enviarConvite(usuario) {
  // "&convite=1" só muda o título da página para "Boas-vindas"
  const link = `${await criarLinkDeSenha('usuario', usuario.id, CONVITE_HORAS * 60)}&convite=1`
  const primeiroNome = usuario.nome.split(' ')[0]
  // Sem "await" no envio: o painel não espera o e-mail sair
  enviarEmail({
    para: usuario.email,
    assunto: 'Seu acesso ao painel da Serra Alta Mineração',
    texto:
      `Olá, ${primeiroNome}!\n\n` +
      `Você recebeu acesso ao painel de gestão da Serra Alta Mineração com o perfil ${PAPEIS[usuario.papel]}.\n` +
      `Para começar, crie a sua senha no link abaixo. Ele vale por ${CONVITE_HORAS} horas e funciona uma vez só:\n\n` +
      `${link}\n\n` +
      `Depois, entre no painel com este e-mail (${usuario.email}) e a senha que você criou.\n\n` +
      'Se você não esperava este convite, ignore este e-mail.',
  }).catch((erro) => console.error('Falha ao enviar o convite:', erro))
}

router.get('/', async (_req, res) => {
  res.json(await db.all(`${SELECT} ORDER BY ativo DESC, nome`))
})

router.post('/', validate({ body: novoSchema }), async (req, res) => {
  const { nome, email, papel } = req.valid.body
  if (await db.get('SELECT 1 FROM usuarios WHERE email = ?', email)) {
    throw new HttpError(409, 'Já existe um usuário com este e-mail', { email: ['E-mail já cadastrado'] })
  }
  // Senha aleatória que ninguém conhece: a pessoa só entra depois de criar a dela pelo convite
  const senhaInutil = bcrypt.hashSync(randomBytes(32).toString('hex'), 10)
  const { id } = await db.get(
    'INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?) RETURNING id',
    nome, email, senhaInutil, papel,
  )
  const usuario = await db.get(`${SELECT} WHERE id = ?`, id)
  await enviarConvite(usuario)
  await registrarAtividade(req, {
    modulo: 'usuarios', acao: 'criou', itemId: id,
    descricao: `Criou o usuário ${nome} (${email}) com o perfil ${PAPEIS[papel]} e enviou o convite`,
  })
  res.status(201).json(usuario)
})

router.put('/:id', validate({ params: idParams, body: edicaoSchema }), async (req, res) => {
  const { id } = req.valid.params
  const { nome, papel, ativo } = req.valid.body
  const atual = await db.get(`${SELECT} WHERE id = ?`, id)
  if (!atual) throw notFoundError('Usuário')

  if (id === req.user.sub && (papel !== 'admin' || !ativo)) {
    throw new HttpError(400, 'Você não pode tirar o seu próprio acesso de administrador nem se desativar.')
  }

  await db.run('UPDATE usuarios SET nome = ?, papel = ?, ativo = ? WHERE id = ?', nome, papel, ativo ? 1 : 0, id)
  // Desativado: cancela qualquer link de senha que ainda estivesse valendo
  if (!ativo) await db.run(`DELETE FROM redefinicoes_senha WHERE tipo = 'usuario' AND dono_id = ?`, id)

  // Histórico: perfil e ativação são as mudanças que mais importam numa auditoria
  const partes = []
  if (atual.nome !== nome) partes.push(`nome: ${atual.nome} → ${nome}`)
  if (atual.papel !== papel) partes.push(`perfil: ${PAPEIS[atual.papel]} → ${PAPEIS[papel]}`)
  if (Boolean(atual.ativo) !== ativo) partes.push(ativo ? 'reativado' : 'desativado')
  if (partes.length) {
    await registrarAtividade(req, {
      modulo: 'usuarios', acao: 'editou', itemId: id,
      descricao: `Alterou o usuário ${nome} (${partes.join('; ')})`,
    })
  }

  res.json(await db.get(`${SELECT} WHERE id = ?`, id))
})

// Reenvia o convite (ex.: a pessoa perdeu o e-mail ou o link venceu)
router.post('/:id/convite', validate({ params: idParams }), async (req, res) => {
  const usuario = await db.get(`${SELECT} WHERE id = ?`, req.valid.params.id)
  if (!usuario) throw notFoundError('Usuário')
  if (!usuario.ativo) throw new HttpError(400, 'Reative o usuário antes de reenviar o convite.')
  await enviarConvite(usuario)
  await registrarAtividade(req, {
    modulo: 'usuarios', acao: 'convite', itemId: usuario.id,
    descricao: `Reenviou o convite para ${usuario.nome} (${usuario.email})`,
  })
  res.json({ mensagem: `Convite reenviado para ${usuario.email}` })
})

export default router
