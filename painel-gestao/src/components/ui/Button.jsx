import clsx from 'clsx'
import { LoaderCircle } from 'lucide-react'

const variantes = {
  primario: 'bg-ocre-500 text-white hover:bg-ocre-600 shadow-sm',
  secundario: 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50',
  fantasma: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
  perigo: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
}

const tamanhos = {
  sm: 'h-8 gap-1.5 px-2.5 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
  icone: 'h-8 w-8 justify-center',
}

export function Button({ variante = 'primario', tamanho = 'md', icone: Icone, carregando, className, children, ...props }) {
  return (
    <button
      type="button"
      className={clsx(
        'inline-flex shrink-0 items-center rounded-lg font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-60',
        variantes[variante],
        tamanhos[tamanho],
        className,
      )}
      disabled={carregando || props.disabled}
      {...props}
    >
      {carregando ? <LoaderCircle className="size-4 animate-spin" /> : Icone && <Icone className="size-4" aria-hidden />}
      {children}
    </button>
  )
}
