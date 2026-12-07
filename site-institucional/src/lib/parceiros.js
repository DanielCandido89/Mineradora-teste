import { GraduationCap, HeartPulse, Leaf, ShieldCheck } from 'lucide-react'

// Ícone de cada área de atuação dos parceiros
export const ICONE_AREA = { saude: HeartPulse, educacao: GraduationCap, seguranca: ShieldCheck, ambiental: Leaf }

// "Logo" do parceiro: monograma com as iniciais das duas primeiras palavras importantes
const POUCO_IMPORTANTES = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'em', 'na', 'no'])

export const monograma = (nome) =>
  nome
    .split(' ')
    .filter((p) => !POUCO_IMPORTANTES.has(p.toLowerCase()))
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
