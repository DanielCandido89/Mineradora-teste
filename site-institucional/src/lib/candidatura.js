import { CircleCheck, CircleDot, CircleX, MessagesSquare, Search } from 'lucide-react'
import { ESCOLARIDADES, STATUS_CANDIDATURA } from '@serra-alta/shared'

/**
 * A pessoa atende à escolaridade exigida pela vaga?
 * ESCOLARIDADES está em ordem crescente, então basta comparar as posições.
 * Retorna null quando não dá para saber (vaga sem exigência ou perfil sem escolaridade).
 */
export function atendeEscolaridade(nivelPessoa, exigido) {
  if (!exigido) return true
  if (!nivelPessoa) return null
  return ESCOLARIDADES.indexOf(nivelPessoa) >= ESCOLARIDADES.indexOf(exigido)
}

// Aparência de cada status (sempre com ícone + texto, nunca só cor)
export const ESTILO_STATUS = {
  enviada: { icone: CircleDot, classe: 'bg-sky-50 text-sky-800 ring-sky-200' },
  em_analise: { icone: Search, classe: 'bg-amber-50 text-amber-800 ring-amber-200' },
  entrevista: { icone: MessagesSquare, classe: 'bg-violet-50 text-violet-800 ring-violet-200' },
  aprovada: { icone: CircleCheck, classe: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  nao_selecionada: { icone: CircleX, classe: 'bg-stone-100 text-stone-600 ring-stone-200' },
}

export const rotuloStatus = (s) => STATUS_CANDIDATURA[s] ?? s

// Etapas mostradas na linha do tempo da candidatura
export const ETAPAS_CANDIDATURA = ['enviada', 'em_analise', 'entrevista', 'resultado']
export const etapaAtual = (status) => (status === 'aprovada' || status === 'nao_selecionada' ? 3 : ETAPAS_CANDIDATURA.indexOf(status))

// Datas vêm do SQLite como "2026-12-04" ou "2026-12-04 10:30:00" (horário local).
// Só a data seria lida como UTC e poderia virar o dia anterior; por isso o meio-dia.
export const dataBR = (texto) =>
  new Date(texto.length === 10 ? `${texto}T12:00:00` : texto.replace(' ', 'T')).toLocaleDateString('pt-BR')
