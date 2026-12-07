import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, MailCheck, Send } from 'lucide-react'
import { TelaAcesso } from '../components/layout/TelaAcesso'
import { Button } from '../components/ui/Button'
import { Campo } from '../components/ui/Campos'
import { api } from '../lib/api'

export default function EsqueciSenha() {
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      const { mensagem } = await api('/auth/esqueci-senha', { method: 'POST', body: { email } })
      setEnviado(mensagem)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <TelaAcesso>
      <h2 className="text-2xl font-bold">Esqueceu a senha?</h2>

      {enviado ? (
        <div className="mt-6 space-y-4">
          <div className="flex gap-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
            <MailCheck className="size-5 shrink-0" aria-hidden />
            <p>{enviado} Confira também a caixa de spam.</p>
          </div>
          {import.meta.env.DEV && (
            <p className="rounded-lg border border-dashed border-stone-300 p-3 text-xs text-stone-500">
              <strong>Modo de teste:</strong> o e-mail não é enviado de verdade. O link aparece no terminal onde a API está rodando.
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-stone-500">Digite seu e-mail corporativo. Vamos mandar um link para você criar uma senha nova.</p>
          <form onSubmit={enviar} className="mt-8 space-y-4">
            <Campo rotulo="E-mail" htmlFor="email">
              <input id="email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </Campo>
            {erro && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {erro}
              </p>
            )}
            <Button type="submit" icone={Send} carregando={enviando} className="w-full justify-center">
              Enviar link
            </Button>
          </form>
        </>
      )}

      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" aria-hidden /> Voltar para o login
      </Link>
    </TelaAcesso>
  )
}
