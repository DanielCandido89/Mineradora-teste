import { z } from 'zod'
import { CATEGORIAS } from '@serra-alta/shared'
import { dataISO, filtroPeriodo, unidadeOpcional } from '../../utils/schemas.js'

export const lancamentoSchema = z
  .object({
    tipo: z.enum(['receita', 'despesa'], { error: 'Escolha receita ou despesa' }),
    descricao: z.string().trim().min(3, 'Descreva o lançamento').max(160),
    categoria: z.string().trim(),
    valor: z.number({ error: 'Informe o valor' }).positive('O valor deve ser maior que zero'),
    data: dataISO,
    unidade_id: unidadeOpcional,
  })
  // A categoria precisa pertencer ao tipo escolhido
  .refine((l) => CATEGORIAS[l.tipo]?.includes(l.categoria), {
    path: ['categoria'],
    message: 'Categoria não combina com o tipo',
  })

export const filtroLancamentos = filtroPeriodo.extend({
  tipo: z.enum(['receita', 'despesa']).optional(),
  categoria: z.string().optional(),
  busca: z.string().trim().optional(),
})
