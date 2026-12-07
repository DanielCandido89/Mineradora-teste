import clsx from 'clsx'

/** Rótulo + campo + mensagem de erro, no padrão visual do site. */
export function CampoSite({ rotulo, erro, id, largo, ajuda, children }) {
  return (
    <div className={clsx(largo && 'sm:col-span-2')}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-pedra-900">{rotulo}</label>
      {children}
      {ajuda && !erro && <p className="mt-1 text-xs text-stone-500">{ajuda}</p>}
      {erro && <p className="mt-1 text-xs text-red-600" role="alert">{erro}</p>}
    </div>
  )
}

/** Converte os "detalhes" de erro da API ({ campo: ['msg'] }) em { campo: 'msg' }. */
export const errosDaApi = (err) =>
  err?.detalhes && typeof err.detalhes === 'object'
    ? Object.fromEntries(Object.entries(err.detalhes).map(([k, v]) => [k, [].concat(v)[0]]))
    : {}

export const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
