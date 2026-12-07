import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import clsx from 'clsx'
import { CircleCheck, LoaderCircle, Mail, MapPin, Phone, Send } from 'lucide-react'
import { ASSUNTOS_CONTATO } from '@serra-alta/shared'
import { HeroPagina } from '../components/Blocos'
import { CampoSite } from '../components/Formulario'
import { Seo } from '../components/Seo'
import { EMPRESA } from '../data/conteudo'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'

const VAZIO = { nome: '', email: '', telefone: '', assunto: '', mensagem: '', vaga_id: '', site: '' }

// Validação no navegador (a API valida de novo — nunca confie só no front-end)
function validar(f) {
  const erros = {}
  if (f.nome.trim().length < 3) erros.nome = 'Informe seu nome'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) erros.email = 'E-mail inválido'
  if (!f.assunto) erros.assunto = 'Escolha um assunto'
  if (f.mensagem.trim().length < 10) erros.mensagem = 'Escreva pelo menos 10 caracteres'
  return erros
}

export default function Contato() {
  const [params] = useSearchParams()
  const { dados: vagas = [] } = useApi('/vagas')
  const [form, setForm] = useState(() => ({
    ...VAZIO,
    assunto: ASSUNTOS_CONTATO.includes(params.get('assunto')) ? params.get('assunto') : '',
    vaga_id: params.get('vaga') ?? '',
  }))
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ tipo: 'ocioso' }) // ocioso | enviando | ok | erro

  const alterar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }))
    setErros((er) => ({ ...er, [campo]: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar(form)
    setErros(encontrados)
    if (Object.keys(encontrados).length) return

    setEstado({ tipo: 'enviando' })
    try {
      const resposta = await api('/contato', {
        method: 'POST',
        body: {
          ...form,
          telefone: form.telefone || null,
          vaga_id: form.assunto === 'Trabalhe conosco' && form.vaga_id ? Number(form.vaga_id) : null,
          site: form.site || undefined,
        },
      })
      setEstado({ tipo: 'ok', mensagem: resposta.mensagem })
      setForm(VAZIO)
    } catch (err) {
      if (err.detalhes) setErros(Object.fromEntries(Object.entries(err.detalhes).map(([k, v]) => [k, [].concat(v)[0]])))
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  const vagaEscolhida = vagas.find((v) => String(v.id) === form.vaga_id)

  return (
    <>
      <Seo titulo="Contato" descricao="Fale com a Serra Alta Mineração: investidores, fornecedores, imprensa, comunidade e candidatos." />
      <HeroPagina tag="Contato" titulo="Vamos conversar?" texto="Investidores, fornecedores, imprensa, comunidade ou candidatos: respondemos em até 2 dias úteis." />

      <section className="py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1fr_1.6fr]">
          <aside className="space-y-6" data-revelar>
            {[
              [MapPin, 'Sede', EMPRESA.sede],
              [Phone, 'Telefone', EMPRESA.telefone],
              [Mail, 'E-mail', EMPRESA.email],
            ].map(([Icone, rotulo, valor]) => (
              <div key={rotulo} className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-pedra-900 text-ocre-400">
                  <Icone className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-stone-500 uppercase">{rotulo}</p>
                  <p className="mt-1 font-medium text-pedra-900">{valor}</p>
                </div>
              </div>
            ))}
            <p className="rounded-xl bg-areia-100 p-5 text-sm leading-relaxed text-stone-600">
              Procurando emprego? Veja as <Link to="/carreiras" className="font-semibold text-ocre-600 underline">vagas abertas</Link> e
              candidate-se pelo botão de cada vaga.
            </p>
            <p className="rounded-xl border border-areia-200 p-5 text-sm leading-relaxed text-stone-600">
              Quer relatar uma situação insegura, assédio ou fraude? Use o{' '}
              <Link to="/canal-de-denuncias" className="font-semibold text-ocre-600 underline">canal de denúncias</Link>, que é sigiloso e aceita relatos anônimos.
            </p>
          </aside>

          {estado.tipo === 'ok' ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-areia-200 bg-white p-12 text-center" role="status">
              <CircleCheck className="size-14 text-emerald-600" aria-hidden />
              <h2 className="mt-4 text-2xl font-bold">Mensagem enviada!</h2>
              <p className="mt-2 max-w-sm text-stone-600">{estado.mensagem}</p>
              <button type="button" onClick={() => setEstado({ tipo: 'ocioso' })} className="btn btn-primario mt-8">
                Enviar outra mensagem
              </button>
            </div>
          ) : (
            <form onSubmit={enviar} noValidate className="grid gap-5 rounded-3xl border border-areia-200 bg-white p-8 sm:grid-cols-2 sm:p-10" data-revelar>
              <CampoSite rotulo="Nome *" erro={erros.nome} id="nome">
                <input id="nome" className={clsx('input', erros.nome && 'border-red-500')} value={form.nome} onChange={alterar('nome')} autoComplete="name" />
              </CampoSite>
              <CampoSite rotulo="E-mail *" erro={erros.email} id="email">
                <input id="email" type="email" className={clsx('input', erros.email && 'border-red-500')} value={form.email} onChange={alterar('email')} autoComplete="email" />
              </CampoSite>
              <CampoSite rotulo="Telefone" id="telefone">
                <input id="telefone" type="tel" className="input" value={form.telefone} onChange={alterar('telefone')} autoComplete="tel" placeholder="(00) 00000-0000" />
              </CampoSite>
              <CampoSite rotulo="Assunto *" erro={erros.assunto} id="assunto">
                <select id="assunto" className={clsx('input', erros.assunto && 'border-red-500')} value={form.assunto} onChange={alterar('assunto')}>
                  <option value="">Selecione...</option>
                  {ASSUNTOS_CONTATO.map((a) => <option key={a}>{a}</option>)}
                </select>
              </CampoSite>

              {form.assunto === 'Trabalhe conosco' && (
                <CampoSite rotulo="Vaga de interesse" id="vaga" largo>
                  <select id="vaga" className="input" value={form.vaga_id} onChange={alterar('vaga_id')}>
                    <option value="">Banco de talentos (nenhuma vaga específica)</option>
                    {vagas.map((v) => <option key={v.id} value={v.id}>{v.titulo}{v.cidade ? ` — ${v.cidade}/${v.uf}` : ''}</option>)}
                  </select>
                  {vagaEscolhida && <p className="mt-1.5 text-xs text-stone-500">Conte sua experiência relacionada a {vagaEscolhida.setor.toLowerCase()}.</p>}
                </CampoSite>
              )}

              <CampoSite rotulo="Mensagem *" erro={erros.mensagem} id="mensagem" largo>
                <textarea id="mensagem" rows={6} className={clsx('input', erros.mensagem && 'border-red-500')} value={form.mensagem} onChange={alterar('mensagem')} />
              </CampoSite>

              {/* Honeypot anti-robô: escondido de pessoas e de leitores de tela */}
              <div className="hidden" aria-hidden>
                <label>Site <input tabIndex={-1} autoComplete="off" value={form.site} onChange={alterar('site')} /></label>
              </div>

              {estado.tipo === 'erro' && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2" role="alert">{estado.mensagem}</p>}

              <div className="sm:col-span-2">
                <button type="submit" className="btn btn-primario w-full sm:w-auto" disabled={estado.tipo === 'enviando'}>
                  {estado.tipo === 'enviando' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                  {estado.tipo === 'enviando' ? 'Enviando...' : 'Enviar mensagem'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
