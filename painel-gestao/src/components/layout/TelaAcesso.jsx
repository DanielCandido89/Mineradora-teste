import { Logo } from './Logo'

/**
 * Molde das telas de acesso (login, "Esqueceu a senha?", criar senha nova):
 * marca à esquerda (some no celular) e o conteúdo à direita.
 */
export function TelaAcesso({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Lado da marca */}
      <div className="relative hidden overflow-hidden bg-stone-900 p-12 text-stone-300 lg:flex lg:flex-col lg:justify-between">
        <CurvasDeNivel />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative max-w-md">
          <p className="text-xs font-semibold tracking-[0.25em] text-ocre-400 uppercase">Painel interno</p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-bold text-white">
            Produção, pessoas e finanças das quatro unidades em um só lugar.
          </h1>
          <p className="mt-4 text-sm text-stone-400">Acesso restrito a colaboradores autorizados da Serra Alta Mineração.</p>
        </div>
        <p className="relative text-xs text-stone-500">Empresa fictícia — projeto de estudo.</p>
      </div>

      {/* Conteúdo */}
      <div className="flex items-center justify-center bg-stone-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo claro />
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Desenho decorativo de curvas de nível (topografia) feito em SVG. */
function CurvasDeNivel() {
  const curvas = Array.from({ length: 14 }, (_, i) => {
    const r = 60 + i * 38
    return `M ${520 - r} 520 C ${520 - r} ${520 - r * 0.9}, ${520 + r * 0.8} ${520 - r * 1.05}, ${520 + r * 1.1} ${520 - r * 0.2} S ${520 + r * 0.4} ${520 + r * 0.9}, ${520 - r} 520`
  })
  return (
    <svg className="absolute -right-40 -bottom-40 size-[900px] text-stone-700/60" viewBox="0 0 1040 1040" fill="none" aria-hidden>
      {curvas.map((d, i) => (
        <path key={i} d={d} stroke="currentColor" strokeWidth={i % 4 === 0 ? 1.6 : 0.8} />
      ))}
    </svg>
  )
}
