import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import clsx from 'clsx'
import { Lock, Menu, ShieldAlert, UserRound, X } from 'lucide-react'
import { useConta } from '../context/ContaContext'
import { Logo } from './Logo'

const PAINEL_URL = import.meta.env.VITE_PAINEL_URL ?? 'http://localhost:5174'

export const LINKS = [
  { para: '/sobre', rotulo: 'Sobre' },
  { para: '/operacoes', rotulo: 'Operações' },
  { para: '/seguranca', rotulo: 'Segurança' },
  { para: '/sustentabilidade', rotulo: 'Sustentabilidade' },
  { para: '/parceiros', rotulo: 'Parceiros' },
  { para: '/carreiras', rotulo: 'Carreiras' },
  { para: '/contato', rotulo: 'Contato' },
]

export function Cabecalho() {
  const { pathname } = useLocation()
  const { conta } = useConta()
  const [aberto, setAberto] = useState(false)
  const [rolou, setRolou] = useState(false)
  const [rotaAnterior, setRotaAnterior] = useState(pathname)

  // Fecha o menu do celular ao navegar
  if (rotaAnterior !== pathname) {
    setRotaAnterior(pathname)
    setAberto(false)
  }

  // Na home, o cabeçalho começa transparente sobre o hero e escurece ao rolar
  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 40)
    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [])

  const solido = rolou || aberto || pathname !== '/'

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        solido ? 'bg-pedra-900/95 shadow-lg shadow-black/10 backdrop-blur' : 'bg-transparent',
      )}
    >
      <div className="container-site flex h-18 items-center justify-between">
        <Link to="/" aria-label="Serra Alta Mineração — início">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 xl:flex" aria-label="Principal">
          {LINKS.map((l) => (
            <NavLink
              key={l.para}
              to={l.para}
              className={({ isActive }) =>
                clsx('relative text-sm font-medium transition hover:text-white', isActive ? 'text-white after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:bg-ocre-500' : 'text-stone-300')
              }
            >
              {l.rotulo}
            </NavLink>
          ))}
          <BotaoConta conta={conta} />
          <a href={PAINEL_URL} className="flex items-center rounded-full p-2 text-stone-400 transition hover:text-white" title="Área restrita (colaboradores)" aria-label="Área restrita (colaboradores)">
            <Lock className="size-4" aria-hidden />
          </a>
        </nav>

        <div className="flex items-center gap-2 xl:hidden">
          <BotaoConta conta={conta} compacto />
          <button type="button" className="rounded-md p-2 text-white" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}>
            {aberto ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {aberto && (
        <nav className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-white/10 bg-pedra-900 xl:hidden" aria-label="Principal (celular)">
          <ul className="container-site py-4">
            {LINKS.map((l) => (
              <li key={l.para}>
                <NavLink to={l.para} className={({ isActive }) => clsx('block py-3 font-display text-lg font-semibold', isActive ? 'text-ocre-400' : 'text-white')}>
                  {l.rotulo}
                </NavLink>
              </li>
            ))}
            <li>
              <Link to="/canal-de-denuncias" className="mt-2 flex items-center gap-2 border-t border-white/10 pt-5 pb-3 text-sm text-stone-300">
                <ShieldAlert className="size-4 text-ocre-400" /> Canal de denúncias
              </Link>
            </li>
            <li>
              <a href={PAINEL_URL} className="flex items-center gap-2 py-3 text-sm text-stone-400">
                <Lock className="size-4" /> Área restrita (colaboradores)
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}

/** "Entrar" para visitantes; "Minha área" com as iniciais para quem está logado. */
function BotaoConta({ conta, compacto = false }) {
  if (!conta) {
    return (
      <Link to="/entrar" className="flex items-center gap-1.5 rounded-full bg-ocre-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-ocre-600">
        <UserRound className="size-3.5" aria-hidden /> Entrar
      </Link>
    )
  }
  const iniciais = conta.nome.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()
  return (
    <Link
      to="/minha-area"
      className={clsx(
        'flex items-center gap-2 rounded-full border border-white/20 p-1 text-xs font-semibold text-stone-200 transition hover:border-ocre-500 hover:text-white',
        !compacto && 'pr-4',
      )}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-ocre-500 text-[11px] font-black text-white" aria-hidden>{iniciais}</span>
      {compacto ? <span className="sr-only">Minha área</span> : 'Minha área'}
    </Link>
  )
}
