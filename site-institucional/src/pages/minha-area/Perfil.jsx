import { useRef, useState } from 'react'
import clsx from 'clsx'
import { CircleCheck, Download, FileText, KeyRound, LoaderCircle, Save, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { CURRICULO_TAMANHO_MAX, ESCOLARIDADES, SETORES } from '@serra-alta/shared'
import { CampoSite, errosDaApi } from '../../components/Formulario'
import { useConta } from '../../context/ContaContext'
import { api, baixar } from '../../lib/api'
import { dataBR } from '../../lib/candidatura'

const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ')
const tamanhoLegivel = (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`)

export default function Perfil() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-6">
        <Curriculo />
        <TrocarSenha />
        <ExcluirConta />
      </div>
      <DadosPessoais />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Curriculo() {
  const { conta, atualizarConta } = useConta()
  const entrada = useRef(null)
  const [arrastando, setArrastando] = useState(false)
  const [estado, setEstado] = useState({ tipo: 'ocioso' })
  const cv = conta.curriculo

  const enviar = async (arquivo) => {
    if (!arquivo) return
    // Validação no navegador (o servidor confere de novo, inclusive o conteúdo do arquivo)
    if (!/\.pdf$/i.test(arquivo.name) && arquivo.type !== 'application/pdf') {
      setEstado({ tipo: 'erro', mensagem: 'Envie o currículo em PDF.' })
      return
    }
    if (arquivo.size > CURRICULO_TAMANHO_MAX) {
      setEstado({ tipo: 'erro', mensagem: `Arquivo de ${tamanhoLegivel(arquivo.size)}. O limite é 5 MB.` })
      return
    }
    setEstado({ tipo: 'enviando' })
    try {
      const nova = await api('/conta/me/curriculo', {
        method: 'PUT',
        body: new Blob([arquivo], { type: 'application/pdf' }),
        headers: { 'X-Nome-Arquivo': encodeURIComponent(arquivo.name) },
      })
      atualizarConta(nova)
      setEstado({ tipo: 'ok' })
    } catch (err) {
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  const remover = async () => {
    if (!window.confirm('Remover seu currículo? Candidaturas já enviadas continuam valendo, mas o RH não verá mais o arquivo.')) return
    atualizarConta(await api('/conta/me/curriculo', { method: 'DELETE' }))
    setEstado({ tipo: 'ocioso' })
  }

  return (
    <section className="rounded-3xl border border-areia-200 bg-white p-7" aria-labelledby="titulo-cv">
      <h2 id="titulo-cv" className="text-xl font-bold">Currículo</h2>
      <p className="mt-1 text-sm text-stone-500">PDF de até 5 MB. É ele que o RH recebe quando você se candidata.</p>

      {cv && (
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-areia-50 p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <FileText className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-pedra-900">{cv.nome_arquivo}</p>
            <p className="text-xs text-stone-500">{tamanhoLegivel(cv.tamanho)} · enviado em {dataBR(cv.enviado_em)}</p>
          </div>
          <button type="button" onClick={() => baixar('/conta/me/curriculo', cv.nome_arquivo)} className="rounded-lg p-2 text-stone-500 hover:bg-white hover:text-pedra-900" title="Baixar" aria-label="Baixar currículo">
            <Download className="size-4" />
          </button>
          <button type="button" onClick={remover} className="rounded-lg p-2 text-stone-500 hover:bg-white hover:text-red-600" title="Remover" aria-label="Remover currículo">
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          enviar(e.dataTransfer.files[0])
        }}
        className={clsx(
          'mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition',
          arrastando ? 'border-ocre-500 bg-ocre-500/5' : 'border-areia-200 hover:border-ocre-300 hover:bg-areia-50',
        )}
      >
        {estado.tipo === 'enviando' ? (
          <LoaderCircle className="size-7 animate-spin text-ocre-600" aria-hidden />
        ) : (
          <Upload className="size-7 text-ocre-600" aria-hidden />
        )}
        <span className="font-semibold text-pedra-900">{estado.tipo === 'enviando' ? 'Enviando...' : cv ? 'Trocar currículo' : 'Enviar currículo'}</span>
        <span className="text-xs text-stone-500">Clique para escolher ou arraste o PDF até aqui</span>
      </button>
      <input
        ref={entrada}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          enviar(e.target.files[0])
          e.target.value = '' // permite enviar o mesmo arquivo de novo
        }}
      />

      <div aria-live="polite">
        {estado.tipo === 'ok' && (
          <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><CircleCheck className="size-4" aria-hidden /> Currículo atualizado!</p>
        )}
        {estado.tipo === 'erro' && <p className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{estado.mensagem}</p>}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

const CAMPOS = ['nome', 'telefone', 'cidade', 'uf', 'escolaridade', 'formacao', 'area_interesse', 'linkedin', 'resumo']

function DadosPessoais() {
  const { conta, atualizarConta } = useConta()
  const [form, setForm] = useState(() => Object.fromEntries(CAMPOS.map((c) => [c, conta[c] ?? ''])))
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ tipo: 'ocioso' })

  const alterar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }))
    setErros((er) => ({ ...er, [campo]: undefined }))
    setEstado({ tipo: 'ocioso' })
  }

  const salvar = async (e) => {
    e.preventDefault()
    if (form.nome.trim().length < 3) {
      setErros({ nome: 'Informe seu nome completo' })
      return
    }
    setEstado({ tipo: 'salvando' })
    try {
      atualizarConta(await api('/conta/me', { method: 'PUT', body: form }))
      setEstado({ tipo: 'ok' })
    } catch (err) {
      setErros(errosDaApi(err))
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  const campo = (id, rotulo, props = {}) => (
    <CampoSite rotulo={rotulo} id={id} erro={erros[id]} largo={props.largo} ajuda={props.ajuda}>
      <input id={id} className={clsx('input', erros[id] && 'border-red-500')} value={form[id]} onChange={alterar(id)} {...props.input} />
    </CampoSite>
  )

  return (
    <form onSubmit={salvar} noValidate className="rounded-3xl border border-areia-200 bg-white p-7 sm:p-8" aria-labelledby="titulo-dados">
      <h2 id="titulo-dados" className="text-xl font-bold">Dados pessoais e profissionais</h2>
      <p className="mt-1 text-sm text-stone-500">O RH vê estas informações junto com o seu currículo.</p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {campo('nome', 'Nome completo *', { largo: true, input: { autoComplete: 'name' } })}
        <CampoSite rotulo="E-mail" id="email-conta" ajuda="Para trocar o e-mail, crie uma nova conta.">
          <input id="email-conta" className="input bg-areia-50 text-stone-500" value={conta.email} readOnly />
        </CampoSite>
        {campo('telefone', 'Telefone', { input: { type: 'tel', autoComplete: 'tel', placeholder: '(00) 00000-0000' } })}
        {campo('cidade', 'Cidade', { input: { autoComplete: 'address-level2' } })}
        <CampoSite rotulo="Estado" id="uf" erro={erros.uf}>
          <select id="uf" className="input" value={form.uf} onChange={alterar('uf')}>
            <option value="">Selecione...</option>
            {UFS.map((u) => <option key={u}>{u}</option>)}
          </select>
        </CampoSite>
        <CampoSite rotulo="Escolaridade" id="escolaridade" erro={erros.escolaridade} ajuda="Usada para mostrar quais vagas você atende.">
          <select id="escolaridade" className="input" value={form.escolaridade} onChange={alterar('escolaridade')}>
            <option value="">Selecione...</option>
            {ESCOLARIDADES.map((e) => <option key={e}>{e}</option>)}
          </select>
        </CampoSite>
        <CampoSite rotulo="Área de interesse" id="area_interesse" erro={erros.area_interesse}>
          <select id="area_interesse" className="input" value={form.area_interesse} onChange={alterar('area_interesse')}>
            <option value="">Selecione...</option>
            {SETORES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </CampoSite>
        {campo('formacao', 'Formação (curso e instituição)', { largo: true, input: { placeholder: 'Ex.: Técnico em Mineração, SENAI Itabira (2023)' } })}
        {campo('linkedin', 'LinkedIn ou portfólio', { largo: true, input: { type: 'url', placeholder: 'https://' } })}
        <CampoSite rotulo="Sobre você" id="resumo" erro={erros.resumo} largo ajuda="Experiências, cursos e certificações (NRs, CNH...).">
          <textarea id="resumo" rows={5} className="input" value={form.resumo} onChange={alterar('resumo')} maxLength={2000} />
        </CampoSite>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4" aria-live="polite">
        <button type="submit" className="btn btn-primario" disabled={estado.tipo === 'salvando'}>
          {estado.tipo === 'salvando' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          Salvar perfil
        </button>
        {estado.tipo === 'ok' && <span className="flex items-center gap-1.5 text-sm text-emerald-700"><CircleCheck className="size-4" aria-hidden /> Perfil salvo</span>}
        {estado.tipo === 'erro' && <span className="text-sm text-red-700" role="alert">{estado.mensagem}</span>}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */

function TrocarSenha() {
  const [form, setForm] = useState({ atual: '', nova: '' })
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ tipo: 'ocioso' })

  const salvar = async (e) => {
    e.preventDefault()
    setEstado({ tipo: 'salvando' })
    try {
      await api('/conta/me/senha', { method: 'PUT', body: form })
      setForm({ atual: '', nova: '' })
      setErros({})
      setEstado({ tipo: 'ok' })
    } catch (err) {
      setErros(errosDaApi(err))
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  return (
    <details className="group rounded-3xl border border-areia-200 bg-white">
      <summary className="flex cursor-pointer items-center gap-3 p-6 font-semibold text-pedra-900 select-none">
        <KeyRound className="size-5 text-ocre-600" aria-hidden /> Trocar senha
      </summary>
      <form onSubmit={salvar} noValidate className="space-y-4 px-6 pb-6">
        <CampoSite rotulo="Senha atual" id="senha-atual" erro={erros.atual}>
          <input id="senha-atual" type="password" className="input" value={form.atual} onChange={(e) => setForm((f) => ({ ...f, atual: e.target.value }))} autoComplete="current-password" />
        </CampoSite>
        <CampoSite rotulo="Nova senha" id="senha-nova" erro={erros.nova} ajuda="Mínimo de 8 caracteres, com letras e números.">
          <input id="senha-nova" type="password" className="input" value={form.nova} onChange={(e) => setForm((f) => ({ ...f, nova: e.target.value }))} autoComplete="new-password" />
        </CampoSite>
        <div className="flex items-center gap-3" aria-live="polite">
          <button type="submit" className="btn btn-primario" disabled={estado.tipo === 'salvando'}>Alterar senha</button>
          {estado.tipo === 'ok' && <span className="text-sm text-emerald-700">Senha alterada!</span>}
        </div>
      </form>
    </details>
  )
}

function ExcluirConta() {
  const { sair } = useConta()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  const excluir = async (e) => {
    e.preventDefault()
    if (!window.confirm('Excluir sua conta de vez? Perfil, currículo e candidaturas serão apagados. Isso não pode ser desfeito.')) return
    try {
      await api('/conta/me', { method: 'DELETE', body: { senha } })
      sair()
    } catch (err) {
      setErro(errosDaApi(err).senha ?? err.message)
    }
  }

  return (
    <details className="rounded-3xl border border-red-200 bg-white">
      <summary className="flex cursor-pointer items-center gap-3 p-6 font-semibold text-red-700 select-none">
        <TriangleAlert className="size-5" aria-hidden /> Excluir minha conta
      </summary>
      <form onSubmit={excluir} className="space-y-4 px-6 pb-6">
        <p className="text-sm leading-relaxed text-stone-600">
          Apaga seu perfil, currículo e candidaturas (direito garantido pela LGPD). Denúncias já enviadas continuam em apuração,
          mas deixam de aparecer para você.
        </p>
        <CampoSite rotulo="Confirme com sua senha" id="senha-excluir" erro={erro}>
          <input id="senha-excluir" type="password" className="input" value={senha} onChange={(e) => { setSenha(e.target.value); setErro('') }} autoComplete="current-password" />
        </CampoSite>
        <button type="submit" className="btn bg-red-600 text-white hover:bg-red-700" disabled={!senha}>
          <Trash2 className="size-4" aria-hidden /> Excluir conta
        </button>
      </form>
    </details>
  )
}
