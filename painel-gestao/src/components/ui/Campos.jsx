import clsx from 'clsx'
import { Search } from 'lucide-react'

/** Envolve um campo com rótulo e mensagem de erro. */
export function Campo({ rotulo, erro, htmlFor, ajuda, className, children }) {
  return (
    <div className={className}>
      {rotulo && (
        <label htmlFor={htmlFor} className="label">
          {rotulo}
        </label>
      )}
      {children}
      {erro ? (
        <p className="mt-1 text-xs text-red-600" role="alert">{erro}</p>
      ) : (
        ajuda && <p className="mt-1 text-xs text-stone-500">{ajuda}</p>
      )}
    </div>
  )
}

/** Select simples. opcoes: [{ valor, rotulo }] ou ['texto'] */
export function Select({ opcoes, vazio, className, ...props }) {
  return (
    <select className={clsx('input pr-8', className)} {...props}>
      {vazio !== undefined && <option value="">{vazio}</option>}
      {opcoes.map((o) => {
        const { valor, rotulo } = typeof o === 'object' ? o : { valor: o, rotulo: o }
        return (
          <option key={valor} value={valor}>
            {rotulo}
          </option>
        )
      })}
    </select>
  )
}

export function Busca({ className, ...props }) {
  return (
    <div className={clsx('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
      <input type="search" className="input pl-9" {...props} />
    </div>
  )
}
