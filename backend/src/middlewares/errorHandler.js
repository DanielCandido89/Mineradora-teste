import { env } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'

export function notFound(req, _res, next) {
  next(new HttpError(404, `Rota não encontrada: ${req.method} ${req.originalUrl}`))
}

// Express reconhece o middleware de erro pelos 4 parâmetros
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ erro: err.message, detalhes: err.details })
  }

  // JSON mal formado no corpo da requisição
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' })
  }

  // Arquivo maior que o limite (ex.: currículo acima de 5 MB)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Arquivo grande demais. O limite é 5 MB.' })
  }

  // Erros de restrição do PostgreSQL, identificados pelo código (SQLSTATE) do erro
  const msg = String(err.message ?? '')
  if (err.code === '23505') { // unique_violation
    return res.status(409).json({ erro: 'Já existe um registro com esse valor único', detalhes: msg })
  }
  if (err.code === '23503') { // foreign_key_violation
    return res.status(409).json({ erro: 'Registro relacionado não existe ou ainda está em uso' })
  }
  if (err.code === '23514') { // check_violation
    return res.status(400).json({ erro: 'Valor fora do permitido', detalhes: msg })
  }

  if (!env.isTest) console.error(err)
  res.status(500).json({ erro: 'Erro interno no servidor' })
}
