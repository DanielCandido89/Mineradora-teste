import clsx from 'clsx'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { variacaoPct } from '../../lib/format'

/**
 * Cartão de indicador (KPI).
 * variacao: número (0.05 = +5%). "positivoEhBom" define se subir é bom (receita) ou ruim (despesa).
 */
export function StatCard({ rotulo, valor, detalhe, variacao, positivoEhBom = true, icone: Icone }) {
  const temVariacao = variacao !== undefined && variacao !== null
  const subiu = temVariacao && variacao > 0
  const bom = temVariacao && (subiu === positivoEhBom || variacao === 0)

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-stone-500">{rotulo}</p>
        {Icone && (
          <span className="rounded-lg bg-stone-100 p-2 text-stone-500">
            <Icone className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="tabular mt-2 font-display text-3xl font-bold tracking-tight text-stone-900">{valor}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {temVariacao && (
          <span
            className={clsx(
              'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold',
              bom ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700',
            )}
          >
            {subiu ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {variacaoPct(variacao)}
          </span>
        )}
        {detalhe && <span className="text-stone-500">{detalhe}</span>}
      </div>
    </div>
  )
}
