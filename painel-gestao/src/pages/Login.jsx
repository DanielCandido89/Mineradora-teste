import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { LogIn } from 'lucide-react'
import { PAPEIS } from '@serra-alta/shared'
import { TelaAcesso } from '../components/layout/TelaAcesso'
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
  const [erro, setErro] = useState(null) // { mensagem, status }
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  // Leva o e-mail já digitado para a tela de "Esqueceu a senha?"
  const linkEsqueci = email ? `/esqueci-senha?email=${encodeURIComponent(email)}` : '/esqueci-senha'

  const entrar = async (e) => {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await login(email, senha)
      navigate(location.state?.de ?? '/', { replace: true })
    } catch (err) {
      setErro({ mensagem: err.message, status: err.status })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <TelaAcesso>
      <h2 className="text-2xl font-bold">Entrar</h2>
      <p className="mt-1 text-sm text-stone-500">Use seu e-mail corporativo.</p>

      <form onSubmit={entrar} className="mt-8 space-y-4">
        <Campo rotulo="E-mail" htmlFor="email">
          <input id="email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Campo>
        <Campo rotulo="Senha" htmlFor="senha">
          <input id="senha" type="password" className="input" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          <div className="mt-1.5 text-right">
            <Link to={linkEsqueci} className="text-xs font-medium text-ocre-600 hover:underline">
              Esqueceu a senha?
            </Link>
          </div>
        </Campo>
        {erro && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            <p>{erro.mensagem}</p>
            {/* Errou e-mail ou senha: oferece a troca de senha ali mesmo */}
            {erro.status === 401 && (
              <Link to={linkEsqueci} className="mt-1 inline-block font-medium underline">
                Esqueceu a senha? Crie uma nova
              </Link>
            )}
          </div>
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
    </TelaAcesso>
  )
}
