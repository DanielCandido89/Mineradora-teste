import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import clsx from 'clsx'
import {
  Check, CircleCheck, Copy, EyeOff, FileSearch, LoaderCircle, Lock, Scale, Search, Send, ShieldCheck, UserRound,
} from 'lucide-react'
import { CATEGORIAS_DENUNCIA, STATUS_DENUNCIA } from '@serra-alta/shared'
import { HeroPagina } from '../components/Blocos'
import { CampoSite, errosDaApi } from '../components/Formulario'
import { Seo } from '../components/Seo'
import { useConta } from '../context/ContaContext'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'

const VAZIO = { categoria: '', unidade_id: '', data_ocorrido: '', descricao: '', anonimo: true, nome: '', email: '', telefone: '', site: '' }
const MINIMO_DESCRICAO = 30
const hoje = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const GARANTIAS = [
  [EyeOff, 'Anonimato de verdade', 'Na denúncia anônima não guardamos nome, e-mail ou telefone. Nem nós sabemos quem enviou.'],
  [Lock, 'Sigilo', 'Só o comitê de ética, independente das áreas envolvidas, tem acesso aos relatos.'],
  [Scale, 'Sem retaliação', 'Quem denuncia de boa-fé é protegido. Retaliação é falta grave e também pode ser denunciada.'],
  [FileSearch, 'Acompanhamento', 'Cada relato gera um protocolo para você consultar o andamento quando quiser.'],
]

export default function CanalDenuncias() {
  const [params, setParams] = useSearchParams()
  const aba = params.get('aba') === 'acompanhar' ? 'acompanhar' : 'denunciar'
  const trocarAba = (nova) => setParams(nova === 'acompanhar' ? { aba: nova } : {}, { replace: true })

  return (
    <>
      <Seo
        titulo="Canal de denúncias"
        descricao="Relate de forma segura e, se quiser, anônima: riscos à segurança, assédio, discriminação, fraude ou danos ambientais."
      />
      <HeroPagina
        tag="Ética e conformidade"
        titulo="Canal de denúncias"
        texto="Viu algo errado? Relate riscos à segurança, assédio, discriminação, fraude ou danos ao meio ambiente. Você pode se identificar ou não."
      />

      <section className="py-20">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.7fr]">
          <aside className="space-y-6" data-revelar>
            {GARANTIAS.map(([Icone, titulo, texto]) => (
              <div key={titulo} className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-pedra-900 text-ocre-400">
                  <Icone className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display font-bold text-pedra-900">{titulo}</p>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">{texto}</p>
                </div>
              </div>
            ))}
            <p className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm leading-relaxed text-red-800">
              <strong>Risco imediato de vida?</strong> Não espere: acione a brigada da unidade pelo rádio (canal 1) ou ligue 193.
              Este canal não é monitorado em tempo real.
            </p>
          </aside>

          <div className="rounded-3xl border border-areia-200 bg-white" data-revelar>
            <div className="flex border-b border-areia-200" role="tablist" aria-label="Canal de denúncias">
              {[
                ['denunciar', 'Fazer denúncia', Send],
                ['acompanhar', 'Acompanhar protocolo', Search],
              ].map(([id, rotulo, Icone]) => (
                <button
                  key={id}
                  id={`aba-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={aba === id}
                  aria-controls={`painel-${id}`}
                  onClick={() => trocarAba(id)}
                  className={clsx(
                    'flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-4 text-sm font-semibold transition',
                    aba === id ? 'border-ocre-500 text-pedra-900' : 'border-transparent text-stone-500 hover:text-pedra-900',
                  )}
                >
                  <Icone className="size-4" aria-hidden /> {rotulo}
                </button>
              ))}
            </div>

            <div id={`painel-${aba}`} role="tabpanel" aria-labelledby={`aba-${aba}`} className="p-8 sm:p-10">
              {aba === 'denunciar' ? <FormDenuncia /> : <ConsultaProtocolo inicial={params.get('protocolo') ?? ''} />}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------ */

function validar(f) {
  const erros = {}
  if (!f.categoria) erros.categoria = 'Escolha uma categoria'
  if (f.descricao.trim().length < MINIMO_DESCRICAO) erros.descricao = `Descreva o ocorrido com pelo menos ${MINIMO_DESCRICAO} caracteres`
  if (!f.anonimo) {
    if (f.nome.trim().length < 3) erros.nome = 'Informe seu nome'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) erros.email = 'Informe um e-mail válido'
  }
  return erros
}

function FormDenuncia() {
  const { dados: unidades = [] } = useApi('/unidades')
  const { conta } = useConta()
  const [form, setForm] = useState(VAZIO)
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ tipo: 'ocioso' }) // ocioso | enviando | ok | erro

  const definir = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErros((er) => ({ ...er, [campo]: undefined }))
  }
  const alterar = (campo) => (e) => definir(campo, e.target.value)

  const escolherModo = (anonimo) => {
    setForm((f) => ({
      ...f,
      anonimo,
      ...(!anonimo && conta && { nome: f.nome || conta.nome, email: f.email || conta.email, telefone: f.telefone || (conta.telefone ?? '') }),
    }))
    setErros({})
  }

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar(form)
    setErros(encontrados)
    if (Object.keys(encontrados).length) {
      document.getElementById(Object.keys(encontrados)[0])?.focus()
      return
    }

    setEstado({ tipo: 'enviando' })
    try {
      const resposta = await api('/denuncias', {
        method: 'POST',
        body: {
          categoria: form.categoria,
          unidade_id: form.unidade_id ? Number(form.unidade_id) : null,
          data_ocorrido: form.data_ocorrido || null,
          descricao: form.descricao,
          anonimo: form.anonimo,
          // Na denúncia anônima os dados pessoais nem saem do navegador
          nome: form.anonimo ? null : form.nome,
          email: form.anonimo ? null : form.email,
          telefone: form.anonimo || !form.telefone ? null : form.telefone,
          site: form.site || undefined,
        },
      })
      setEstado({ tipo: 'ok', ...resposta, noHistorico: Boolean(conta && !form.anonimo) })
      setForm(VAZIO)
    } catch (err) {
      setErros(errosDaApi(err))
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  if (estado.tipo === 'ok') {
    return <Recebida protocolo={estado.protocolo} mensagem={estado.mensagem} noHistorico={estado.noHistorico} onNova={() => setEstado({ tipo: 'ocioso' })} />
  }

  const caracteres = form.descricao.trim().length

  return (
    <form onSubmit={enviar} noValidate className="grid gap-5 sm:grid-cols-2">
      {/* Quem está logado vê onde a denúncia vai parar */}
      {conta ? (
        <p className="flex items-start gap-2 rounded-xl bg-areia-100 px-4 py-3 text-sm text-stone-700 sm:col-span-2">
          <UserRound className="mt-0.5 size-4 shrink-0 text-ocre-600" aria-hidden />
          <span>
            Você está conectado como <strong>{conta.nome}</strong>. Denúncias <strong>identificadas</strong> ficam
            em <Link to="/minha-area/denuncias" className="font-semibold text-ocre-600 underline">Minhas denúncias</Link>. As <strong>anônimas</strong> não
            são ligadas à sua conta: guarde o protocolo.
          </span>
        </p>
      ) : (
        <p className="text-sm text-stone-500 sm:col-span-2">
          Quer guardar suas denúncias identificadas em um histórico? <Link to="/entrar?voltar=/canal-de-denuncias" className="font-semibold text-ocre-600 underline">Entre na sua conta</Link>.
        </p>
      )}

      {/* Escolha entre anônimo e identificado */}
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold text-pedra-900">Como você quer enviar?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [true, 'Anônimo', 'Sem nenhum dado pessoal', EyeOff],
            [false, 'Identificado', conta ? 'Fica no seu histórico da conta' : 'Podemos falar com você se precisar', UserRound],
          ].map(([valor, titulo, texto, Icone]) => (
            <label
              key={titulo}
              className={clsx(
                'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ocre-500/40',
                form.anonimo === valor ? 'border-ocre-500 bg-ocre-500/5' : 'border-areia-200 hover:bg-areia-50',
              )}
            >
              <input type="radio" name="anonimo" className="sr-only" checked={form.anonimo === valor} onChange={() => escolherModo(valor)} />
              <Icone className={clsx('mt-0.5 size-5 shrink-0', form.anonimo === valor ? 'text-ocre-600' : 'text-stone-400')} aria-hidden />
              <span>
                <span className="block font-semibold text-pedra-900">{titulo}</span>
                <span className="block text-sm text-stone-500">{texto}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <CampoSite rotulo="Categoria *" erro={erros.categoria} id="categoria">
        <select id="categoria" className={clsx('input', erros.categoria && 'border-red-500')} value={form.categoria} onChange={alterar('categoria')}>
          <option value="">Selecione...</option>
          {CATEGORIAS_DENUNCIA.map((c) => <option key={c}>{c}</option>)}
        </select>
      </CampoSite>
      <CampoSite rotulo="Onde aconteceu" id="unidade_id" erro={erros.unidade_id}>
        <select id="unidade_id" className="input" value={form.unidade_id} onChange={alterar('unidade_id')}>
          <option value="">Prefiro não informar / outro local</option>
          {unidades.map((u) => <option key={u.id} value={u.id}>{u.nome} ({u.cidade}/{u.uf})</option>)}
        </select>
      </CampoSite>
      <CampoSite rotulo="Quando aconteceu" id="data_ocorrido" erro={erros.data_ocorrido}>
        <input id="data_ocorrido" type="date" max={hoje()} className="input" value={form.data_ocorrido} onChange={alterar('data_ocorrido')} />
      </CampoSite>

      <CampoSite rotulo="O que aconteceu? *" erro={erros.descricao} id="descricao" largo>
        <textarea
          id="descricao"
          rows={7}
          className={clsx('input', erros.descricao && 'border-red-500')}
          value={form.descricao}
          onChange={alterar('descricao')}
          placeholder="Conte o que viu, quando, onde e quem estava envolvido. Quanto mais detalhes, melhor a apuração."
          aria-describedby="descricao-contador"
        />
        <p id="descricao-contador" className={clsx('mt-1 text-right text-xs tabular', caracteres < MINIMO_DESCRICAO ? 'text-stone-400' : 'text-emerald-700')}>
          {caracteres < MINIMO_DESCRICAO ? `${caracteres}/${MINIMO_DESCRICAO} caracteres mínimos` : `${caracteres} caracteres`}
        </p>
      </CampoSite>

      {!form.anonimo && (
        <>
          <CampoSite rotulo="Nome *" erro={erros.nome} id="nome">
            <input id="nome" className={clsx('input', erros.nome && 'border-red-500')} value={form.nome} onChange={alterar('nome')} autoComplete="name" />
          </CampoSite>
          <CampoSite rotulo="E-mail *" erro={erros.email} id="email">
            <input id="email" type="email" className={clsx('input', erros.email && 'border-red-500')} value={form.email} onChange={alterar('email')} autoComplete="email" />
          </CampoSite>
          <CampoSite rotulo="Telefone" id="telefone">
            <input id="telefone" type="tel" className="input" value={form.telefone} onChange={alterar('telefone')} autoComplete="tel" placeholder="(00) 00000-0000" />
          </CampoSite>
        </>
      )}

      {/* Honeypot anti-robô: escondido de pessoas e de leitores de tela */}
      <div className="hidden" aria-hidden>
        <label>Site <input tabIndex={-1} autoComplete="off" value={form.site} onChange={alterar('site')} /></label>
      </div>

      {estado.tipo === 'erro' && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2" role="alert">{estado.mensagem}</p>}

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn btn-primario" disabled={estado.tipo === 'enviando'}>
          {estado.tipo === 'enviando' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
          {estado.tipo === 'enviando' ? 'Enviando...' : 'Enviar denúncia'}
        </button>
        <p className="flex items-center gap-1.5 text-xs text-stone-500">
          <Lock className="size-3.5" aria-hidden /> Conexão protegida. Acesso restrito ao comitê de ética.
        </p>
      </div>
    </form>
  )
}

function Recebida({ protocolo, mensagem, noHistorico, onNova }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(protocolo)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      /* navegador sem permissão de área de transferência: o protocolo continua visível na tela */
    }
  }

  return (
    <div className="py-6 text-center" role="status">
      <CircleCheck className="mx-auto size-14 text-emerald-600" aria-hidden />
      <h2 className="mt-4 text-2xl font-bold">Denúncia recebida</h2>
      <p className="mx-auto mt-2 max-w-md text-stone-600">{mensagem}</p>

      <div className="mx-auto mt-8 max-w-sm rounded-2xl bg-pedra-900 p-6">
        <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">Seu protocolo</p>
        <p className="mt-2 font-mono text-3xl font-bold tracking-wider text-white">{protocolo}</p>
        <button type="button" onClick={copiar} className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-stone-200 transition hover:border-ocre-500">
          {copiado ? <Check className="size-3.5 text-emerald-400" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copiado ? 'Copiado!' : 'Copiar protocolo'}
        </button>
      </div>
      {noHistorico ? (
        <p className="mx-auto mt-4 max-w-md text-sm text-stone-600">
          Ela também ficou salva em <Link to="/minha-area/denuncias" className="font-semibold text-ocre-600 underline">Minhas denúncias</Link>.
        </p>
      ) : (
        <p className="mx-auto mt-4 max-w-md text-sm font-medium text-ocre-700">
          Anote este número. Ele é a única forma de acompanhar uma denúncia anônima e não pode ser recuperado depois.
        </p>
      )}
      <button type="button" onClick={onNova} className="btn btn-contorno mt-8 text-pedra-900 hover:bg-areia-100">
        Fazer outra denúncia
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const ETAPAS_STATUS = ['recebida', 'em_analise', 'concluida']

function ConsultaProtocolo({ inicial }) {
  const [protocolo, setProtocolo] = useState(inicial)
  const [estado, setEstado] = useState({ tipo: 'ocioso' }) // ocioso | buscando | ok | erro

  const consultar = async (e) => {
    e.preventDefault()
    const valor = protocolo.trim().toUpperCase()
    if (!/^SA-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(valor)) {
      setEstado({ tipo: 'erro', mensagem: 'Digite o protocolo no formato SA-XXXX-XXXX.' })
      return
    }
    setEstado({ tipo: 'buscando' })
    try {
      const dados = await api(`/denuncias/${encodeURIComponent(valor)}`)
      setEstado({ tipo: 'ok', dados })
    } catch (err) {
      setEstado({ tipo: 'erro', mensagem: err.status === 404 ? 'Protocolo não encontrado. Confira se digitou corretamente.' : err.message })
    }
  }

  const d = estado.dados
  const posicao = d ? ETAPAS_STATUS.indexOf(d.status) : -1

  return (
    <div>
      <form onSubmit={consultar} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="protocolo" className="sr-only">Número do protocolo</label>
        <input
          id="protocolo"
          className="input font-mono uppercase sm:flex-1"
          placeholder="SA-XXXX-XXXX"
          value={protocolo}
          onChange={(e) => setProtocolo(e.target.value)}
          maxLength={14}
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="btn btn-primario" disabled={estado.tipo === 'buscando'}>
          {estado.tipo === 'buscando' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
          Consultar
        </button>
      </form>

      {estado.tipo === 'erro' && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{estado.mensagem}</p>}

      {estado.tipo === 'ocioso' && (
        <p className="mt-6 text-sm leading-relaxed text-stone-500">
          Digite o protocolo recebido ao enviar a denúncia. Por segurança, a consulta mostra só o andamento e a resposta do comitê,
          nunca o conteúdo do relato.
        </p>
      )}

      {estado.tipo === 'ok' && (
        <div className="mt-8 space-y-6" role="status">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-xl font-bold text-pedra-900">{d.protocolo}</p>
            <p className="text-sm text-stone-500">
              {d.categoria} · enviada em {new Date(d.criado_em.replace(' ', 'T')).toLocaleDateString('pt-BR')}
            </p>
          </div>

          {d.status === 'arquivada' ? (
            <p className="rounded-xl bg-areia-100 px-5 py-4 text-sm text-stone-700">
              <strong>Arquivada.</strong> O comitê analisou o relato e encerrou o caso sem medidas adicionais.
            </p>
          ) : (
            <ol className="grid grid-cols-3 gap-2" aria-label="Andamento">
              {ETAPAS_STATUS.map((s, i) => (
                <li key={s} aria-current={i === posicao ? 'step' : undefined}>
                  <span className={clsx('block h-1.5 rounded-full', i <= posicao ? 'bg-ocre-500' : 'bg-areia-200')} />
                  <span className={clsx('mt-2 flex items-center gap-1 text-xs font-semibold sm:text-sm', i <= posicao ? 'text-pedra-900' : 'text-stone-400')}>
                    {i < posicao && <Check className="size-3.5 text-ocre-600" aria-hidden />}
                    {STATUS_DENUNCIA[s]}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div className="rounded-xl border border-areia-200 p-5">
            <p className="text-xs font-semibold tracking-widest text-stone-500 uppercase">Resposta do comitê de ética</p>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-stone-700">
              {d.resposta ?? 'Ainda não há resposta. O prazo para a primeira análise é de até 10 dias úteis.'}
            </p>
            {d.atualizado_em !== d.criado_em && (
              <p className="mt-3 text-xs text-stone-400">Atualizado em {new Date(d.atualizado_em.replace(' ', 'T')).toLocaleString('pt-BR')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
