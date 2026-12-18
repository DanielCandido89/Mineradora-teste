import { Router } from 'express'
import { z } from 'zod'
import { validate } from '../../middlewares/validate.js'
import { HttpError } from '../../utils/httpError.js'
import { dadosDoRelatorio, mesAtual, somarMeses } from './relatorios.dados.js'
import { gerarPdf } from './relatorios.pdf.js'

// Relatório mensal em PDF (Financeiro e Produção). Cada perfil recebe só as seções que pode ver.
const router = Router()

const filtro = z.object({
  // Sem "mes", usa o último mês fechado
  mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM').optional(),
})

router.get('/mensal.pdf', validate({ query: filtro }), async (req, res) => {
  const mes = req.valid.query.mes ?? somarMeses(mesAtual(), -1)
  if (mes > mesAtual()) throw new HttpError(400, 'Esse mês ainda não começou')

  const dados = await dadosDoRelatorio(mes, req.user.papel)
  const pdf = await gerarPdf(dados, {
    emitidoPor: req.user.nome,
    emitidoEm: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }),
  })

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="relatorio-${mes}.pdf"`,
    'Cache-Control': 'private, no-store',
  })
  res.send(pdf)
})

export default router
