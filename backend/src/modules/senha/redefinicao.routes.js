import { createHash, randomBytes } from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { db, transaction } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
import { enviarEmail } from '../../utils/email.js'
import { HttpError } from '../../utils/httpError.js'
import { emailSchema, senhaNova } from '../../utils/schemas.js'

/*
 * "Esqueceu a senha?" — usado pelo painel (tipo "usuario") e pelo site (tipo "conta").
 *
 * 1. POST /esqueci-senha    { email }          → se o e-mail existir, manda um link por e-mail
 * 2. POST /redefinir-senha  { token, senha }   → o link traz o token; troca a senha
 *
 * Segurança:
 * - A resposta do passo 1 é sempre a mesma, exista o e-mail ou não (não revela quem tem conta).
 * - O token é aleatório (32 bytes) e no banco fica só o hash dele.
 * - O link vale 30 minutos e funciona uma vez só. Pedir de novo cancela o link anterior.
 */

const VALIDADE_MINUTOS = 30

// "ativos": usuário desativado do painel não pode pedir nem usar link de senha
const TIPOS = {
  usuario: { tabela: 'usuarios', ativos: 'AND ativo = 1', link: () => `${env.painelUrl}/redefinir-senha`, onde: 'no painel de gestão' },
  conta: { tabela: 'contas', ativos: '', link: () => `${env.siteUrl}/redefinir-senha`, onde: 'na área do candidato' },
}

const MENSAGEM_PEDIDO =
  'Se esse e-mail estiver cadastrado, enviamos um link para criar uma senha nova. Ele vale por 30 minutos.'
const LINK_INVALIDO = 'Este link é inválido, já foi usado ou expirou. Peça um novo em "Esqueceu a senha?".'

const hash = (token) => createHash('sha256').update(token).digest('hex')
const agora = () => new Date().toISOString()

const esqueciSchema = z.object({ email: emailSchema })
const redefinirSchema = z.object({
  token: z.string().trim().min(20, 'Link incompleto').max(200),
  senha: senhaNova,
})

const limitar = (limit, erro) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit, skip: () => env.isTest, message: { erro } })

/**
 * Cria um link de uso único para a pessoa definir a senha e devolve o endereço completo.
 * Usado pelo "Esqueceu a senha?" (30 minutos) e pelo convite de usuário novo do painel (48 horas).
 * Cancela qualquer link anterior da mesma pessoa.
 */
export async function criarLinkDeSenha(tipo, donoId, minutos = VALIDADE_MINUTOS) {
  const token = randomBytes(32).toString('base64url')
  const expira = new Date(Date.now() + minutos * 60 * 1000).toISOString()

  await transaction(async () => {
    // Limpa pedidos vencidos de todo mundo e os pedidos anteriores desta pessoa
    await db.run('DELETE FROM redefinicoes_senha WHERE expira_em < ?', agora())
    await db.run('DELETE FROM redefinicoes_senha WHERE tipo = ? AND dono_id = ?', tipo, donoId)
    await db.run(
      'INSERT INTO redefinicoes_senha (tipo, dono_id, token_hash, expira_em) VALUES (?, ?, ?, ?)',
      tipo, donoId, hash(token), expira,
    )
  })

  return `${TIPOS[tipo].link()}?token=${token}`
}

/** Cria o router de redefinição de senha para o painel ("usuario") ou para o site ("conta"). */
export function rotasDeRedefinicao(tipo) {
  const { tabela, ativos, onde } = TIPOS[tipo]
  const router = Router()

  router.post(
    '/esqueci-senha',
    limitar(5, 'Muitos pedidos de troca de senha. Aguarde alguns minutos.'),
    validate({ body: esqueciSchema }),
    async (req, res) => {
      const dono = await db.get(`SELECT id, nome, email FROM ${tabela} WHERE email = ? ${ativos}`, req.valid.body.email)

      if (dono) {
        const link = await criarLinkDeSenha(tipo, dono.id)
        const primeiroNome = dono.nome.split(' ')[0]
        // Sem "await": a resposta não espera o e-mail sair (e não fica mais lenta quando o e-mail existe)
        enviarEmail({
          para: dono.email,
          assunto: 'Serra Alta Mineração — troca de senha',
          texto:
            `Olá, ${primeiroNome}!\n\n` +
            `Recebemos um pedido para trocar a sua senha ${onde} da Serra Alta Mineração.\n` +
            `Para criar uma senha nova, abra o link abaixo. Ele vale por ${VALIDADE_MINUTOS} minutos e funciona uma vez só:\n\n` +
            `${link}\n\n` +
            'Se não foi você que pediu, ignore este e-mail. Sua senha continua a mesma.',
        }).catch((erro) => console.error('Falha ao enviar e-mail de troca de senha:', erro))
      }

      res.json({ mensagem: MENSAGEM_PEDIDO })
    },
  )

  router.post(
    '/redefinir-senha',
    limitar(10, 'Muitas tentativas. Aguarde alguns minutos.'),
    validate({ body: redefinirSchema }),
    async (req, res) => {
      const { token, senha } = req.valid.body
      const novoHash = bcrypt.hashSync(senha, 10)

      const donoId = await transaction(async () => {
        // FOR UPDATE: trava o pedido até o fim da transação. Se o mesmo link for usado duas vezes
        // ao mesmo tempo, a segunda espera a primeira terminar e aí já encontra "usado_em" preenchido.
        const pedido = await db.get(
          'SELECT * FROM redefinicoes_senha WHERE token_hash = ? AND tipo = ? FOR UPDATE', hash(token), tipo,
        )
        if (!pedido || pedido.usado_em || pedido.expira_em < agora()) throw new HttpError(400, LINK_INVALIDO)

        const { changes } = await db.run(`UPDATE ${tabela} SET senha_hash = ? WHERE id = ? ${ativos}`, novoHash, pedido.dono_id)
        if (!changes) throw new HttpError(400, LINK_INVALIDO) // a conta foi apagada (ou desativada) depois do pedido

        await db.run('UPDATE redefinicoes_senha SET usado_em = ? WHERE id = ?', agora(), pedido.id)
        return pedido.dono_id
      })

      // Histórico de atividades: só existe para o painel (contas do site não entram)
      if (tipo === 'usuario') {
        const usuario = await db.get('SELECT id, nome FROM usuarios WHERE id = ?', donoId)
        await registrarAtividade(req, { modulo: 'acesso', acao: 'trocou_senha', descricao: 'Criou uma senha nova pelo link do e-mail', usuario })
      }

      res.json({ mensagem: 'Senha alterada. Você já pode entrar com a senha nova.' })
    },
  )

  return router
}
