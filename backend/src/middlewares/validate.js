import { z } from 'zod'
import { HttpError } from '../utils/httpError.js'

/**
 * Valida body, query e/ou params com Zod.
 * Os dados já validados (e convertidos) ficam em req.valid.body / req.valid.query / req.valid.params.
 *
 * Exemplo: router.post('/', validate({ body: meuSchema }), handler)
 */
export const validate = (schemas) => (req, _res, next) => {
  req.valid ??= {}
  for (const parte of ['params', 'query', 'body']) {
    if (!schemas[parte]) continue
    const resultado = schemas[parte].safeParse(req[parte] ?? {})
    if (!resultado.success) {
      throw new HttpError(400, 'Dados inválidos', z.flattenError(resultado.error).fieldErrors)
    }
    req.valid[parte] = resultado.data
  }
  next()
}
