import { z } from 'zod'

// Schemas reutilizados por vários módulos

export const dataISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')

export const idParams = z.object({
  id: z.coerce.number().int().positive(),
})

export const unidadeOpcional = z.number().int().positive().nullable().optional()

/** Filtro de período comum às listagens (?inicio=2026-01-01&fim=2026-01-31&unidade_id=1) */
export const filtroPeriodo = z.object({
  inicio: dataISO.optional(),
  fim: dataISO.optional(),
  unidade_id: z.coerce.number().int().positive().optional(),
})

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido')).pipe(z.string().max(120))

/** Regra de senha nova (cadastro, troca e redefinição): 8+ caracteres, com letras e números. */
export const senhaNova = z
  .string()
  .min(8, 'A senha precisa de pelo menos 8 caracteres')
  .max(72, 'Senha longa demais') // limite do bcrypt
  .regex(/[A-Za-z]/, 'Use pelo menos uma letra')
  .regex(/\d/, 'Use pelo menos um número')
