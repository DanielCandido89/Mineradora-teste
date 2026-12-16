import jwt from 'jsonwebtoken'
import { PERMISSOES } from '@serra-alta/shared'
import { env } from '../config/env.js'
import { db } from '../database/connection.js'
import { HttpError } from '../utils/httpError.js'

/**
 * Exige um token JWT válido no cabeçalho "Authorization: Bearer <token>".
 * Também confere no banco, a cada pedido, se o usuário ainda existe e está ativo, e usa o
 * perfil ATUAL dele: desativar alguém ou trocar o perfil vale na hora, sem esperar o token vencer.
 */
export async function authenticate(req, _res, next) {
  const cabecalho = req.headers.authorization ?? ''
  if (!cabecalho.startsWith('Bearer ')) throw new HttpError(401, 'Faça login para continuar')

  let dados
  try {
    dados = jwt.verify(cabecalho.slice(7), env.jwtSecret)
  } catch {
    throw new HttpError(401, 'Sessão expirada ou inválida. Entre novamente.')
  }

  const usuario = await db.get('SELECT id, nome, papel, ativo FROM usuarios WHERE id = ?', dados.sub)
  if (!usuario || !usuario.ativo) throw new HttpError(401, 'Seu acesso foi desativado. Fale com o administrador.')

  req.user = { sub: usuario.id, nome: usuario.nome, papel: usuario.papel }
  next()
}

/** Libera a rota só para os papéis que podem acessar o módulo (ver PERMISSOES em shared). */
export const authorize = (modulo) => (req, _res, next) => {
  const permitidos = PERMISSOES[modulo] ?? []
  if (!permitidos.includes(req.user?.papel)) {
    throw new HttpError(403, 'Seu perfil não tem acesso a este módulo')
  }
  next()
}

export const podeAcessar = (papel, modulo) => (PERMISSOES[modulo] ?? []).includes(papel)

/* ------------------------------------------------------------------ */
/* Contas do site (candidatos)                                         */
/* ------------------------------------------------------------------ */

// Chave diferente da do painel: um token do site NUNCA é aceito nas rotas do painel
// (e vice-versa), mesmo que os ids coincidam.
const segredoSite = `${env.jwtSecret}:contas-do-site`

export const assinarTokenConta = (conta) =>
  jwt.sign({ sub: conta.id, tipo: 'conta' }, segredoSite, { expiresIn: '7d' })

const lerTokenConta = (req) => {
  const cabecalho = req.headers.authorization ?? ''
  if (!cabecalho.startsWith('Bearer ')) return null
  try {
    const dados = jwt.verify(cabecalho.slice(7), segredoSite)
    return dados.tipo === 'conta' ? dados : null
  } catch {
    return null
  }
}

/** Exige login de uma conta do site. Coloca o id em req.contaId. */
export function authenticateConta(req, _res, next) {
  const dados = lerTokenConta(req)
  if (!dados) throw new HttpError(401, 'Entre na sua conta para continuar')
  req.contaId = Number(dados.sub)
  next()
}

/** Login opcional: se houver um token válido, preenche req.contaId; se não, segue sem erro. */
export function contaOpcional(req, _res, next) {
  const dados = lerTokenConta(req)
  if (dados) req.contaId = Number(dados.sub)
  next()
}
