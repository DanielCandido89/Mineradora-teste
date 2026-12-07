import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { LogIn } from 'lucide-react'
import { PAPEIS } from '@serra-alta/shared'
import { Logo } from '../components/layout/Logo'
import { Button } from '../components/ui/Button'
import { Campo } from '../components/ui/Campos'
import { useAuth } from '../context/AuthContext'

// Contas de demonstração criadas pelo seed (senha: serra123)
const CONTAS_DEMO = [
  ['admin@serraalta.com', 'admin'],
  ['financeiro@serraalta.com', 'financeiro'],
  ['operacoes@serraalta.com', 'operacoes'],
  ['rh@serraalta.com', 'rh'],
]

export default function Login() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  const entrar = async (e) => {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await login(email, senha)
      navigate(location.state?.de ?? '/', { replace: true })
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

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

      {/* Formulário */}
      <div className="flex items-center justify-center bg-stone-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo claro />
          </div>
          <h2 className="text-2xl font-bold">Entrar</h2>
          <p className="mt-1 text-sm text-stone-500">Use seu e-mail corporativo.</p>

          <form onSubmit={entrar} className="mt-8 space-y-4">
            <Campo rotulo="E-mail" htmlFor="email">
              <input id="email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Campo>
            <Campo rotulo="Senha" htmlFor="senha">
              <input id="senha" type="password" className="input" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
            </Campo>
            {erro && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {erro}
              </p>
            )}
            <Button type="submit" icone={LogIn} carregando={enviando} className="w-full justify-center">
              Entrar
            </Button>
          </form>

          <div className="mt-10 rounded-xl border border-dashed border-stone-300 p-4">
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Contas de demonstração</p>
            <p className="mt-1 text-xs text-stone-500">
              Senha de todas: <code className="rounded bg-stone-200 px-1">serra123</code>. Cada perfil vê módulos diferentes.
            </p>
            <ul className="mt-3 space-y-1">
              {CONTAS_DEMO.map(([conta, papel]) => (
                <li key={conta}>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(conta)
                      setSenha('serra123')
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-stone-100"
                  >
                    <span className="text-stone-700">{conta}</span>
                    <span className="text-xs text-stone-400">{PAPEIS[papel]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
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
