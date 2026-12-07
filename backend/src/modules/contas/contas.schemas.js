import { z } from 'zod'
import { ESCOLARIDADES } from '@serra-alta/shared'

const email = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido')).pipe(z.string().max(120))
const senhaNova = z
  .string()
  .min(8, 'A senha precisa de pelo menos 8 caracteres')
  .max(72, 'Senha longa demais') // limite do bcrypt
  .regex(/[A-Za-z]/, 'Use pelo menos uma letra')
  .regex(/\d/, 'Use pelo menos um número')

// Campo de texto opcional: string vazia vira null
const opcional = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => v || null)

export const cadastroSchema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome completo').max(100),
  email,
  senha: senhaNova,
  aceite: z.literal(true, { error: 'É preciso aceitar a política de privacidade' }),
})

export const loginContaSchema = z.object({
  email,
  senha: z.string().min(1, 'Informe a senha'),
})

export const perfilSchema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome completo').max(100),
  telefone: opcional(20),
  cidade: opcional(80),
  uf: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, 'UF com 2 letras')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  escolaridade: z.enum(ESCOLARIDADES, { error: 'Escolaridade inválida' }).nullable().optional().or(z.literal('').transform(() => null)),
  formacao: opcional(150),
  area_interesse: opcional(80),
  linkedin: opcional(200).refine((v) => !v || /^https?:\/\/\S+$/.test(v), 'Use um endereço começando com https://'),
  resumo: opcional(2000),
})

export const trocarSenhaSchema = z.object({
  atual: z.string().min(1, 'Informe a senha atual'),
  nova: senhaNova,
})

export const excluirContaSchema = z.object({
  senha: z.string().min(1, 'Confirme com sua senha'),
})

export const candidaturaSchema = z.object({
  vaga_id: z.number({ error: 'Vaga inválida' }).int().positive(),
  mensagem: opcional(1000),
})
