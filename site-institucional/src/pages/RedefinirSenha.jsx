import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import clsx from 'clsx'
import { CircleCheck, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { CampoSite, errosDaApi } from '../components/Formulario'
import { Seo } from '../components/Seo'
import { TelaConta } from '../components/TelaConta'
import { api } from '../lib/api'

export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [form, setForm] = useState({ senha: '', confirmar: '' })
  const [erros, setErros] = useState({})
  const [verSenha, setVerSenha] = useState(false)
  const [estado, setEstado] = useState({ tipo: token ? 'ocioso' : 'erro', mensagem: token ? '' : 'Link incompleto. Abra o link exatamente como veio no e-mail.' })

  const alterar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }))
    setErros((er) => ({ ...er, [campo]: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const er = {}
    if (form.senha.length < 8) er.senha = 'Use pelo menos 8 caracteres'
    else if (!/[A-Za-z]/.test(form.senha) || !/\d/.test(form.senha)) er.senha = 'Misture letras e números'
    if (form.confirmar !== form.senha) er.confirmar = 'As senhas não são iguais'
    setErros(er)
    if (Object.keys(er).length) return

    setEstado({ tipo: 'enviando' })
    try {
      const { mensagem } = await api('/conta/redefinir-senha', { method: 'POST', body: { token, senha: form.senha } })
      setEstado({ tipo: 'feito', mensagem })
    } catch (err) {
      setErros(errosDaApi(err))
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  if (estado.tipo === 'feito') {
    return (
      <>
        <Seo titulo="Senha alterada" />
        <TelaConta titulo="Senha alterada">
          <div className="space-y-5">
            <div className="flex gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
              <CircleCheck className="size-5 shrink-0" aria-hidden />
              <p>{estado.mensagem}</p>
            </div>
            <Link to="/entrar" className="btn btn-primario w-full">Entrar</Link>
          </div>
        </TelaConta>
      </>
    )
  }

  return (
    <>
      <Seo titulo="Criar senha nova" descricao="Crie uma senha nova para a sua conta na área do candidato." />
      <TelaConta titulo="Criar senha nova" subtitulo="Escolha uma senha com pelo menos 8 caracteres, misturando letras e números.">
        <form onSubmit={enviar} noValidate className="space-y-5">
          <CampoSite rotulo="Senha nova" erro={erros.senha} id="senha">
            <div className="relative">
              <input
                id="senha"
                type={verSenha ? 'text' : 'password'}
                className={clsx('input pr-12', erros.senha && 'border-red-500')}
                value={form.senha}
                onChange={alterar('senha')}
                autoComplete="new-password"
                autoFocus
              />
              <button type="button" onClick={() => setVerSenha((v) => !v)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-pedra-900" aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'}>
                {verSenha ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </CampoSite>
          <CampoSite rotulo="Repita a senha nova" erro={erros.confirmar} id="confirmar">
            <input
              id="confirmar"
              type={verSenha ? 'text' : 'password'}
              className={clsx('input', erros.confirmar && 'border-red-500')}
              value={form.confirmar}
              onChange={alterar('confirmar')}
              autoComplete="new-password"
            />
          </CampoSite>

          {estado.tipo === 'erro' && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              <p>{estado.mensagem}</p>
              <Link to="/esqueci-senha" className="mt-1 inline-block font-semibold underline">Pedir um link novo</Link>
            </div>
          )}

          <button type="submit" className="btn btn-primario w-full" disabled={estado.tipo === 'enviando' || !token}>
            {estado.tipo === 'enviando' && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            Salvar senha nova
          </button>
        </form>
      </TelaConta>
    </>
  )
}
