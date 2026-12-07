import clsx from 'clsx'
import { Check } from 'lucide-react'
import { ESTILO_STATUS, ETAPAS_CANDIDATURA, etapaAtual, rotuloStatus } from '../lib/candidatura'

export function BadgeStatus({ status }) {
  const { icone: Icone, classe } = ESTILO_STATUS[status] ?? ESTILO_STATUS.enviada
  return (
    <span className={clsx('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', classe)}>
      <Icone className="size-3.5" aria-hidden /> {rotuloStatus(status)}
    </span>
  )
}

const ROTULOS_ETAPA = { enviada: 'Enviada', em_analise: 'Em análise', entrevista: 'Entrevista', resultado: 'Resultado' }

/** Linha do tempo: Enviada → Em análise → Entrevista → Resultado. */
export function LinhaDoTempo({ status }) {
  const atual = etapaAtual(status)
  const reprovada = status === 'nao_selecionada'
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label="Andamento da candidatura">
      {ETAPAS_CANDIDATURA.map((etapa, i) => {
        const feita = i <= atual
        const final = i === 3 && feita
        return (
          <li key={etapa} aria-current={i === atual ? 'step' : undefined}>
            <span
              className={clsx(
                'block h-1.5 rounded-full',
                !feita ? 'bg-areia-200' : final && reprovada ? 'bg-stone-400' : final ? 'bg-emerald-600' : 'bg-ocre-500',
              )}
            />
            <span className={clsx('mt-1.5 flex items-center gap-1 text-[11px] font-semibold sm:text-xs', feita ? 'text-pedra-900' : 'text-stone-400')}>
              {i < atual && <Check className="size-3 text-ocre-600" aria-hidden />}
              {final ? rotuloStatus(status) : ROTULOS_ETAPA[etapa]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
