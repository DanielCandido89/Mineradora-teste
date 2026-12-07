import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import clsx from 'clsx'
import { Briefcase, Eye, EyeOff, FileUp, LoaderCircle, LogIn, ShieldCheck, UserPlus } from 'lucide-react'
import { CampoSite, EMAIL_VALIDO, errosDaApi } from '../components/Formulario'
import { Seo } from '../components/Seo'
import { Topografia } from '../components/Topografia'
import { useConta } from '../context/ContaContext'

const VANTAGENS = [
  [FileUp, 'Envie seu currículo uma vez', 'Use o mesmo PDF em todas as candidaturas e troque quando quiser.'],
  [Briefcase, 'Veja o que cada vaga exige', 'Escolaridade, experiência e requisitos, comparados com o seu perfil.'],
  [ShieldCheck, 'Acompanhe tudo em um lugar', 'Status das candidaturas e histórico das suas denúncias identificadas.'],
]

// Só aceita destinos internos no "voltar" (evita redirecionar para outro site)
const destinoSeguro = (v) => (v && v.startsWith('/') && !v.startsWith('//') ? v : '/minha-area')

export default function Entrar() {
  const { conta, carregando, entrar, cadastrar } = useConta()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const modo = params.get('modo') === 'cadastro' ? 'cadastro' : 'entrar'
  const voltar = destinoSeguro(params.get('voltar'))

  const [form, setForm] = useState({ nome: '', email: '', senha: '', aceite: false })
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ tipo: 'ocioso' })
  const [verSenha, setVerSenha] = useState(false)

  if (!carregando && conta) return <Navigate to={voltar} replace />

  const trocarModo = (novo) => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (novo === 'cadastro') n.set('modo', 'cadastro')
      else n.delete('modo')
      return n
    }, { replace: true })
    setErros({})
    setEstado({ tipo: 'ocioso' })
  }

  const alterar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [campo]: valor }))
    setErros((er) => ({ ...er, [campo]: undefined }))
  }

  const validar = () => {
    const er = {}
    if (modo === 'cadastro' && form.nome.trim().length < 3) er.nome = 'Informe seu nome completo'
    if (!EMAIL_VALIDO.test(form.email)) er.email = 'E-mail inválido'
    if (modo === 'cadastro') {
      if (form.senha.length < 8) er.senha = 'Use pelo menos 8 caracteres'
      else if (!/[A-Za-z]/.test(form.senha) || !/\d/.test(form.senha)) er.senha = 'Misture letras e números'
      if (!form.aceite) er.aceite = 'É preciso aceitar para criar a conta'
    } else if (!form.senha) er.senha = 'Informe a senha'
    return er
  }

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar()
    setErros(encontrados)
    if (Object.keys(encontrados).length) return
    setEstado({ tipo: 'enviando' })
    try {
      if (modo === 'cadastro') await cadastrar({ nome: form.nome, email: form.email, senha: form.senha, aceite: true })
      else await entrar(form.email, form.senha)
      navigate(voltar, { replace: true })
    } catch (err) {
      setErros(errosDaApi(err))
      setEstado({ tipo: 'erro', mensagem: err.message, status: err.status })
    }
  }

  const forca = forcaSenha(form.senha)
  // Leva o e-mail já digitado para a tela de "Esqueceu a senha?"
  const linkEsqueci = form.email ? `/esqueci-senha?email=${encodeURIComponent(form.email)}` : '/esqueci-senha'

  return (
    <>
      <Seo titulo={modo === 'cadastro' ? 'Criar conta' : 'Entrar'} descricao="Área do candidato da Serra Alta Mineração: currículo, vagas e acompanhamento." />
      <section className="relative overflow-hidden bg-pedra-900 pt-32 pb-24">
        <Topografia className="text-white/[0.06]" cx={0.15} cy={0.8} />
        <div className="container-site relative grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
          <div className="text-stone-300" data-revelar>
            <p className="tag text-ocre-400">Área do candidato</p>
            <h1 className="mt-4 text-4xl leading-tight font-extrabold text-white sm:text-5xl">
              {modo === 'cadastro' ? 'Crie sua conta e candidate-se em poucos cliques.' : 'Bem-vindo de volta.'}
            </h1>
            <ul className="mt-10 space-y-6">
              {VANTAGENS.map(([Icone, titulo, texto]) => (
                <li key={titulo} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/5 text-ocre-400">
                    <Icone className="size-5" aria-hidden />
                  </span>
                  <div>
                    <p className="font-semibold text-white">{titulo}</p>
                    <p className="text-sm text-stone-400">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-2xl shadow-black/30 sm:p-10" data-revelar>
            <div className="mb-8 grid grid-cols-2 rounded-full bg-areia-100 p-1 text-sm font-semibold" role="tablist">
              {[['entrar', 'Entrar', LogIn], ['cadastro', 'Criar conta', UserPlus]].map(([id, rotulo, Icone]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={modo === id}
                  onClick={() => trocarModo(id)}
                  className={clsx('flex items-center justify-center gap-2 rounded-full py-2.5 transition', modo === id ? 'bg-white text-pedra-900 shadow-sm' : 'text-stone-500 hover:text-pedra-900')}
                >
                  <Icone className="size-4" aria-hidden /> {rotulo}
                </button>
              ))}
            </div>

            <form onSubmit={enviar} noValidate className="space-y-5">
              {modo === 'cadastro' && (
                <CampoSite rotulo="Nome completo" erro={erros.nome} id="nome">
                  <input id="nome" className={clsx('input', erros.nome && 'border-red-500')} value={form.nome} onChange={alterar('nome')} autoComplete="name" />
                </CampoSite>
              )}
              <CampoSite rotulo="E-mail" erro={erros.email} id="email">
                <input id="email" type="email" className={clsx('input', erros.email && 'border-red-500')} value={form.email} onChange={alterar('email')} autoComplete="email" />
              </CampoSite>
              <CampoSite rotulo="Senha" erro={erros.senha} id="senha" ajuda={modo === 'cadastro' ? 'Mínimo de 8 caracteres, com letras e números.' : undefined}>
                <div className="relative">
                  <input
                    id="senha"
                    type={verSenha ? 'text' : 'password'}
                    className={clsx('input pr-12', erros.senha && 'border-red-500')}
                    value={form.senha}
                    onChange={alterar('senha')}
                    autoComplete={modo === 'cadastro' ? 'new-password' : 'current-password'}
                  />
                  <button type="button" onClick={() => setVerSenha((v) => !v)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-pedra-900" aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'}>
                    {verSenha ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {modo === 'cadastro' && form.senha && (
                  <div className="mt-2 flex items-center gap-2" aria-live="polite">
                    <div className="flex flex-1 gap-1" aria-hidden>
                      {[0, 1, 2].map((i) => (
                        <span key={i} className={clsx('h-1 flex-1 rounded-full', i < forca.nivel ? forca.cor : 'bg-areia-200')} />
                      ))}
                    </div>
                    <span className="text-xs text-stone-500">Senha {forca.rotulo}</span>
                  </div>
                )}
                {modo === 'entrar' && (
                  <div className="mt-2 text-right">
                    <Link to={linkEsqueci} className="text-xs font-semibold text-ocre-600 hover:underline">
                      Esqueceu a senha?
                    </Link>
                  </div>
                )}
              </CampoSite>

              {modo === 'cadastro' && (
                <div>
                  <label className="flex items-start gap-3 text-sm text-stone-600">
                    <input type="checkbox" checked={form.aceite} onChange={alterar('aceite')} className="mt-0.5 size-4 accent-ocre-600" />
                    <span>
                      Concordo com o uso dos meus dados para processos seletivos, conforme a LGPD. Posso excluir minha conta a qualquer momento.
                    </span>
                  </label>
                  {erros.aceite && <p className="mt-1 text-xs text-red-600" role="alert">{erros.aceite}</p>}
                </div>
              )}

              {estado.tipo === 'erro' && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  <p>{estado.mensagem}</p>
                  {/* Errou e-mail ou senha: oferece a troca de senha ali mesmo */}
                  {modo === 'entrar' && estado.status === 401 && (
                    <Link to={linkEsqueci} className="mt-1 inline-block font-semibold underline">
                      Esqueceu a senha? Crie uma nova
                    </Link>
                  )}
                </div>
              )}

              <button type="submit" className="btn btn-primario w-full" disabled={estado.tipo === 'enviando'}>
                {estado.tipo === 'enviando' && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                {modo === 'cadastro' ? 'Criar minha conta' : 'Entrar'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-stone-500">
              {modo === 'cadastro' ? 'Já tem conta? ' : 'Ainda não tem conta? '}
              <button type="button" onClick={() => trocarModo(modo === 'cadastro' ? 'entrar' : 'cadastro')} className="font-semibold text-ocre-600 hover:underline">
                {modo === 'cadastro' ? 'Entrar' : 'Cadastre-se grátis'}
              </button>
            </p>
            <p className="mt-6 border-t border-areia-200 pt-5 text-center text-xs text-stone-400">
              É colaborador da Serra Alta? Use a <a href={import.meta.env.VITE_PAINEL_URL ?? 'http://localhost:5174'} className="underline">área restrita</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

function forcaSenha(s) {
  let pontos = 0
  if (s.length >= 8) pontos++
  if (/[A-Za-z]/.test(s) && /\d/.test(s)) pontos++
  if (s.length >= 12 || /[^A-Za-z0-9]/.test(s)) pontos++
  return [
    { nivel: 1, rotulo: 'fraca', cor: 'bg-red-500' },
    { nivel: 1, rotulo: 'fraca', cor: 'bg-red-500' },
    { nivel: 2, rotulo: 'média', cor: 'bg-amber-500' },
    { nivel: 3, rotulo: 'forte', cor: 'bg-emerald-600' },
  ][pontos]
}
