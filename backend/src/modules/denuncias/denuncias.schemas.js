import { z } from 'zod'
import { CATEGORIAS_DENUNCIA, STATUS_DENUNCIA } from '@serra-alta/shared'
import { dataISO } from '../../utils/schemas.js'

export const novaDenunciaSchema = z
  .object({
    categoria: z.enum(CATEGORIAS_DENUNCIA, { error: 'Escolha uma categoria' }),
    unidade_id: z.number().int().positive().nullable().optional(),
    data_ocorrido: dataISO.nullable().optional(),
    descricao: z.string().trim().min(30, 'Descreva o ocorrido com pelo menos 30 caracteres').max(5000),
    anonimo: z.boolean({ error: 'Informe se a denúncia é anônima' }),
    nome: z.string().trim().max(100).nullable().optional(),
    email: z.string().trim().toLowerCase().max(120).nullable().optional(),
    telefone: z.string().trim().max(20).nullable().optional(),
    site: z.string().max(0).optional(), // honeypot anti-robô
  })
  // Quem escolhe se identificar precisa deixar nome e um e-mail válido
  .superRefine((d, ctx) => {
    if (d.anonimo) return
    if (!d.nome || d.nome.length < 3) ctx.addIssue({ code: 'custom', path: ['nome'], message: 'Informe seu nome' })
    if (!d.email || !z.email().safeParse(d.email).success) ctx.addIssue({ code: 'custom', path: ['email'], message: 'Informe um e-mail válido' })
  })

export const protocoloParams = z.object({
  protocolo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^SA-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Protocolo no formato SA-XXXX-XXXX'),
})

export const atualizarDenunciaSchema = z.object({
  status: z.enum(Object.keys(STATUS_DENUNCIA)),
  resposta: z.string().trim().max(3000).nullable().optional(),
})
