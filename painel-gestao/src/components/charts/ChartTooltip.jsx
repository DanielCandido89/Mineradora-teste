/**
 * Tooltip padrão dos gráficos.
 * formatarValor: (valor) => texto  |  formatarRotulo: (rótulo do eixo X) => texto
 */
export function ChartTooltip({ active, payload, label, formatarValor = String, formatarRotulo = (l) => l, total }) {
  if (!active || !payload?.length) return null
  const soma = payload.reduce((s, p) => s + (Number(p.value) || 0), 0)

  return (
    <div className="min-w-44 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-stone-800">{formatarRotulo(label)}</p>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={p.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-stone-600">
              <span className="size-2 rounded-sm" style={{ background: p.color ?? p.fill }} aria-hidden />
              {p.name}
            </span>
            <span className="tabular font-medium text-stone-900">{formatarValor(p.value)}</span>
          </li>
        ))}
      </ul>
      {total && payload.length > 1 && (
        <p className="mt-1.5 flex justify-between border-t border-stone-100 pt-1.5 text-stone-600">
          Total <span className="tabular font-semibold text-stone-900">{formatarValor(soma)}</span>
        </p>
      )}
    </div>
  )
}
