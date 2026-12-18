import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import {
  Briefcase, Cog, ExternalLink, FileText, FileUser, HardHat, History, LayoutDashboard, LogOut, Mail, Menu, Mountain, ShieldAlert, UserCog, Users, Wallet, X,
} from 'lucide-react'
import { PAPEIS } from '@serra-alta/shared'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../lib/api'
import { iniciais } from '../../lib/format'
import { Logo } from './Logo'

const SITE_URL = import.meta.env.VITE_SITE_URL ?? 'http://localhost:5173'

// "modulo" liga cada item às permissões definidas em shared/
const MENU = [
  { para: '/', rotulo: 'Visão geral', icone: LayoutDashboard, modulo: 'dashboard' },
  { para: '/financeiro', rotulo: 'Financeiro', icone: Wallet, modulo: 'financeiro' },
  { para: '/producao', rotulo: 'Produção', icone: Mountain, modulo: 'producao' },
  { para: '/equipamentos', rotulo: 'Equipamentos', icone: Cog, modulo: 'equipamentos' },
  { para: '/funcionarios', rotulo: 'Funcionários', icone: Users, modulo: 'funcionarios' },
  { para: '/vagas', rotulo: 'Vagas', icone: Briefcase, modulo: 'vagas' },
  { para: '/candidaturas', rotulo: 'Candidaturas', icone: FileUser, modulo: 'candidaturas' },
  { para: '/mensagens', rotulo: 'Mensagens', icone: Mail, modulo: 'contatos' },
  { para: '/denuncias', rotulo: 'Denúncias', icone: ShieldAlert, modulo: 'denuncias' },
  { para: '/usuarios', rotulo: 'Usuários', icone: UserCog, modulo: 'usuarios' },
  { para: '/relatorios', rotulo: 'Relatórios', icone: FileText, modulo: 'relatorios' },
  { para: '/atividades', rotulo: 'Atividades', icone: History, modulo: 'atividades' },
]

export function AppLayout() {
  const { usuario, logout, pode } = useAuth()
  const [menuAberto, setMenuAberto] = useState(false)
  const location = useLocation()
  const [rotaAnterior, setRotaAnterior] = useState(location.pathname)

  // Fecha o menu do celular ao trocar de página
  if (rotaAnterior !== location.pathname) {
    setRotaAnterior(location.pathname)
    setMenuAberto(false)
  }

  // Contador de mensagens não lidas no menu
  const { data: contatos } = useQuery({
    queryKey: ['/contatos', ''],
    queryFn: () => api('/contatos'),
    enabled: pode('contatos'),
    refetchInterval: 60_000,
  })
  const naoLidas = contatos?.filter((c) => !c.lido).length ?? 0

  // Denúncias ainda sem análise (só para quem tem acesso)
  const { data: denuncias } = useQuery({
    queryKey: ['/denuncias', ''],
    queryFn: () => api('/denuncias'),
    enabled: pode('denuncias'),
    refetchInterval: 60_000,
  })
  // Candidaturas que o RH ainda não abriu
  const { data: candidaturas } = useQuery({
    queryKey: ['/candidaturas', ''],
    queryFn: () => api('/candidaturas'),
    enabled: pode('candidaturas'),
    refetchInterval: 60_000,
  })

  const pendentes = {
    contatos: naoLidas,
    denuncias: denuncias?.filter((d) => d.status === 'recebida').length ?? 0,
    candidaturas: candidaturas?.filter((c) => c.status === 'enviada').length ?? 0,
  }

  const itens = MENU.filter((i) => pode(i.modulo))

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-800 bg-stone-900 px-4 py-3 lg:hidden">
        <Logo />
        <button type="button" onClick={() => setMenuAberto(true)} className="rounded-md p-2 text-stone-300 hover:bg-stone-800" aria-label="Abrir menu">
          <Menu className="size-5" />
        </button>
      </header>

      {menuAberto && <div className="fixed inset-0 z-40 bg-stone-950/60 lg:hidden" onClick={() => setMenuAberto(false)} aria-hidden />}

      {/* Menu lateral */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-stone-900 text-stone-300 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          menuAberto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Logo />
          <button type="button" onClick={() => setMenuAberto(false)} className="rounded-md p-1 text-stone-400 lg:hidden" aria-label="Fechar menu">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Principal">
          {itens.map(({ para, rotulo, icone: Icone, modulo }) => (
            <NavLink
              key={para}
              to={para}
              end={para === '/'}
              className={({ isActive }) =>
                clsx(
                  'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive ? 'bg-stone-800 text-white' : 'hover:bg-stone-800/60 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icone className={clsx('size-4', isActive ? 'text-ocre-400' : 'text-stone-500 group-hover:text-stone-300')} aria-hidden />
                  <span className="flex-1">{rotulo}</span>
                  {pendentes[modulo] > 0 && (
                    <span className="tabular rounded-full bg-ocre-500 px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                      {pendentes[modulo]}
                      <span className="sr-only"> pendentes</span>
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}

          <a
            href={SITE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-stone-800/60 hover:text-white"
          >
            <ExternalLink className="size-4 text-stone-500" aria-hidden />
            Ver site institucional
          </a>
        </nav>

        <div className="border-t border-stone-800 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-ocre-500/15 text-sm font-semibold text-ocre-300">
              {iniciais(usuario.nome)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{usuario.nome}</p>
              <p className="flex items-center gap-1 truncate text-xs text-stone-400">
                <HardHat className="size-3" aria-hidden /> {PAPEIS[usuario.papel]}
              </p>
            </div>
            <button type="button" onClick={logout} className="rounded-md p-2 text-stone-400 hover:bg-stone-800 hover:text-white" title="Sair" aria-label="Sair">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
