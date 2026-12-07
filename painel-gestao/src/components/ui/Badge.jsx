import clsx from 'clsx'

// Cores de estado: sempre acompanhadas de ícone + texto (nunca só a cor)
const tons = {
  neutro: 'bg-stone-100 text-stone-700 ring-stone-200',
  bom: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  atencao: 'bg-amber-50 text-amber-800 ring-amber-200',
  serio: 'bg-orange-50 text-orange-800 ring-orange-200',
  critico: 'bg-red-50 text-red-800 ring-red-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
  marca: 'bg-ocre-50 text-ocre-700 ring-ocre-100',
}

export function Badge({ tom = 'neutro', icone: Icone, children, className }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', tons[tom], className)}>
      {Icone && <Icone className="size-3.5" aria-hidden />}
      {children}
    </span>
  )
}
