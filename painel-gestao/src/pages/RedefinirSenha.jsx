import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, CircleCheck, KeyRound } from 'lucide-react'
import { TelaAcesso } from '../components/layout/TelaAcesso'
import { Button } from '../components/ui/Button'
import { Campo } from '../components/ui/Campos'
import { api } from '../lib/api'

export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const convite = params.get('convite') === '1' // veio do convite de usuário novo
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [erro, setErro] = useState(token ? '' : 'Link incompleto. Abra o link exatamente como veio no e-mail.')
  const [feito, setFeito] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha)) {
      return setErro('A senha precisa de pelo menos 8 caracteres, com letras e números.')
    }
    if (confirmar !== senha) return setErro('As senhas não são iguais.')
    setErro('')
    setEnviando(true)
    try {
      const { mensagem } = await api('/auth/redefinir-senha', { method: 'POST', body: { token, senha } })
      setFeito(mensagem)
    } catch (err) {
      setErro(err.detalhes?.senha?.[0] ?? err.message)
    } finally {
      setEnviando(false)
    }
  }

  if (feito) {
    return (
      <TelaAcesso>
        <h2 className="text-2xl font-bold">{convite ? 'Senha criada' : 'Senha alterada'}</h2>
        <div className="mt-6 flex gap-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          <CircleCheck className="size-5 shrink-0" aria-hidden />
          <p>{feito}</p>
        </div>
        <Link to="/login" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-ocre-500 text-sm font-medium text-white shadow-sm hover:bg-ocre-600">
          Entrar
        </Link>
      </TelaAcesso>
    )
  }

  return (
    <TelaAcesso>
      <h2 className="text-2xl font-bold">{convite ? 'Boas-vindas! Crie sua senha' : 'Criar senha nova'}</h2>
      <p className="mt-1 text-sm text-stone-500">Pelo menos 8 caracteres, misturando letras e números.</p>

      <form onSubmit={enviar} className="mt-8 space-y-4">
        <Campo rotulo="Senha nova" htmlFor="senha">
          <input id="senha" type="password" className="input" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
        </Campo>
        <Campo rotulo="Repita a senha nova" htmlFor="confirmar">
          <input id="confirmar" type="password" className="input" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} required />
        </Campo>
        {erro && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            <p>{erro}</p>
            <Link to="/esqueci-senha" className="mt-1 inline-block font-medium underline">
              Pedir um link novo
            </Link>
          </div>
        )}
        <Button type="submit" icone={KeyRound} carregando={enviando} disabled={!token} className="w-full justify-center">
          {convite ? 'Criar senha' : 'Salvar senha nova'}
        </Button>
      </form>

      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" aria-hidden /> Voltar para o login
      </Link>
    </TelaAcesso>
  )
}
