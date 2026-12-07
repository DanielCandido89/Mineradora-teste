import { z } from 'zod'
import { SETORES, STATUS_FUNCIONARIO, TURNOS } from '@serra-alta/shared'
import { dataISO, unidadeOpcional } from '../../utils/schemas.js'

export const funcionarioSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo').max(120),
  email: z.string().trim().email('E-mail inválido').nullable().optional().or(z.literal('').transform(() => null)),
  cargo: z.string().trim().min(2, 'Informe o cargo').max(80),
  setor: z.enum(SETORES, { error: 'Setor inválido' }),
  unidade_id: unidadeOpcional,
  salario: z.number({ error: 'Informe o salário' }).nonnegative('O salário não pode ser negativo').max(200_000),
  admissao: dataISO,
  turno: z.enum(TURNOS, { error: 'Turno inválido' }),
  status: z.enum(Object.keys(STATUS_FUNCIONARIO)).default('ativo'),
})
