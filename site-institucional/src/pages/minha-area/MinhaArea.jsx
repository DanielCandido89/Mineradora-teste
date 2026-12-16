import { Suspense, useEffect, useRef } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import clsx from 'clsx'
import { Briefcase, FileUser, LayoutGrid, LoaderCircle, LogOut, ShieldAlert } from 'lucide-react'
import { Seo } from '../../components/Seo'
import { Topografia } from '../../components/Topografia'
import { useConta } from '../../context/ContaContext'

const ABAS = [
  { para: '/minha-area', rotulo: 'Visão geral', icone: LayoutGrid, fim: true },
  { para: '/minha-area/perfil', rotulo: 'Currículo e perfil', icone: FileUser },
  { para: '/minha-area/vagas', rotulo: 'Vagas e candidaturas', icone: Briefcase },
  { para: '/minha-area/denuncias', rotulo: 'Minhas denúncias', icone: ShieldAlert },
]

/** Moldura da área do candidato: exige login e mostra as abas. */
export default function MinhaArea() {
  const { conta, carregando, sair } = useConta()
  const { pathname, search } = useLocation()
  const abas = useRef(null)

  // No celular as abas rolam para o lado: mantém a aba atual visível
  useEffect(() => {
    abas.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [pathname, conta])

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-areia-50 text-stone-500">
        <LoaderCircle className="size-6 animate-spin" aria-label="Carregando" />
      </div>
    )
  }
  if (!conta) return <Navigate to={`/entrar?voltar=${encodeURIComponent(pathname + search)}`} replace />

  const primeiroNome = conta.nome.split(' ')[0]

  return (
    <>
      <Seo titulo="Minha área" />
      <section className="relative overflow-hidden bg-pedra-900 pt-32 pb-0 text-stone-300">
        <Topografia className="text-white/[0.05]" cx={0.9} cy={0.2} />
        <div className="container-site relative">
          <div className="flex flex-wrap items-end justify-between gap-6 pb-10">
            <div className="flex min-w-0 items-center gap-5">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-ocre-500 font-display text-2xl font-black text-white" aria-hidden>
                {conta.nome.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="tag text-ocre-400">Área do candidato</p>
                <h1 className="mt-1 text-3xl font-extrabold text-white sm:text-4xl">Olá, {primeiroNome}!</h1>
                {/* break-all: e-mail comprido quebra a linha em vez de vazar da tela do celular */}
                <p className="mt-1 text-sm break-all text-stone-400">{conta.email}</p>
              </div>
            </div>
            <button type="button" onClick={sair} className="btn btn-contorno text-stone-200">
              <LogOut className="size-4" aria-hidden /> Sair
            </button>
          </div>

          <nav ref={abas} className="-mb-px flex gap-1 overflow-x-auto" aria-label="Seções da minha área">
            {ABAS.map(({ para, rotulo, icone: Icone, fim }) => (
              <NavLink
                key={para}
                to={para}
                end={fim}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2 rounded-t-xl px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition',
                    isActive ? 'bg-areia-50 text-pedra-900' : 'text-stone-400 hover:bg-white/5 hover:text-white',
                  )
                }
              >
                <Icone className="size-4" aria-hidden /> {rotulo}
              </NavLink>
            ))}
          </nav>
        </div>
      </section>

      <div className="container-site py-12">
        <Suspense fallback={<LoaderCircle className="mx-auto size-6 animate-spin text-stone-400" aria-label="Carregando" />}>
          <Outlet />
        </Suspense>
      </div>
    </>
  )
}
