/** Erro com status HTTP. Lançado nas rotas e tratado no errorHandler. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const notFoundError = (o = 'Registro') => new HttpError(404, `${o} não encontrado`)
