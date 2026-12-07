import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import clsx from 'clsx'
import { LoaderCircle, MailCheck } from 'lucide-react'
import { CampoSite, EMAIL_VALIDO } from '../components/Formulario'
import { Seo } from '../components/Seo'
import { TelaConta } from '../components/TelaConta'
import { api } from '../lib/api'

export default function EsqueciSenha() {
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState({ tipo: 'ocioso' })

  const enviar = async (e) => {
    e.preventDefault()
    if (!EMAIL_VALIDO.test(email)) return setErro('E-mail inválido')
    setEstado({ tipo: 'enviando' })
    try {
      const { mensagem } = await api('/conta/esqueci-senha', { method: 'POST', body: { email } })
      setEstado({ tipo: 'enviado', mensagem })
    } catch (err) {
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  return (
    <>
      <Seo titulo="Esqueceu a senha?" descricao="Crie uma senha nova para a sua conta na área do candidato." />
      <TelaConta
        titulo="Esqueceu a senha?"
        subtitulo={estado.tipo === 'enviado' ? undefined : 'Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.'}
      >
        {estado.tipo === 'enviado' ? (
          <div className="space-y-5">
            <div className="flex gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
              <MailCheck className="size-5 shrink-0" aria-hidden />
              <p>{estado.mensagem} Confira também a caixa de spam.</p>
            </div>
            {import.meta.env.DEV && (
              <p className="rounded-xl border border-dashed border-areia-300 p-4 text-xs text-stone-500">
                <strong>Modo de teste:</strong> o e-mail não é enviado de verdade. O link aparece no terminal onde a API está
                rodando.
              </p>
            )}
            <Link to="/entrar" className="btn btn-primario w-full">Voltar para o login</Link>
          </div>
        ) : (
          <form onSubmit={enviar} noValidate className="space-y-5">
            <CampoSite rotulo="E-mail" erro={erro} id="email">
              <input
                id="email"
                type="email"
                className={clsx('input', erro && 'border-red-500')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setErro('')
                }}
                autoComplete="email"
                autoFocus
              />
            </CampoSite>
            {estado.tipo === 'erro' && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{estado.mensagem}</p>}
            <button type="submit" className="btn btn-primario w-full" disabled={estado.tipo === 'enviando'}>
              {estado.tipo === 'enviando' && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
              Enviar link
            </button>
            <p className="text-center text-sm text-stone-500">
              Lembrou a senha? <Link to="/entrar" className="font-semibold text-ocre-600 hover:underline">Entrar</Link>
            </p>
          </form>
        )}
      </TelaConta>
    </>
  )
}
