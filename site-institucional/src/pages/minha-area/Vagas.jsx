import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import clsx from 'clsx'
import {
  Briefcase, Check, ChevronDown, CircleAlert, CircleCheck, Clock, FileWarning, GraduationCap, LoaderCircle, MapPin, Send, Users,
} from 'lucide-react'
import { BadgeStatus, LinhaDoTempo } from '../../components/StatusCandidatura'
import { useConta } from '../../context/ContaContext'
import { useApi } from '../../hooks/useApi'
import { useDadosConta } from '../../hooks/useDadosConta'
import { api } from '../../lib/api'
import { atendeEscolaridade, dataBR } from '../../lib/candidatura'

export default function Vagas() {
  const { conta } = useConta()
  const [params] = useSearchParams()
  const destaque = Number(params.get('vaga')) || null
  const { dados: vagas = [], carregando } = useApi('/vagas')
  const candidaturas = useDadosConta('/conta/me/candidaturas')
  const [setor, setSetor] = useState('')
  const [soCompativeis, setSoCompativeis] = useState(false)

  const porVaga = useMemo(() => new Map((candidaturas.dados ?? []).map((c) => [c.vaga_id, c])), [candidaturas.dados])
  const setores = useMemo(() => [...new Set(vagas.map((v) => v.setor))].sort(), [vagas])
  const filtradas = vagas.filter(
    (v) => (!setor || v.setor === setor) && (!soCompativeis || atendeEscolaridade(conta.escolaridade, v.escolaridade) !== false),
  )

  // Vindo de /carreiras ("Candidatar-se"): rola até a vaga escolhida
  useEffect(() => {
    if (!destaque || !vagas.length) return
    requestAnimationFrame(() => document.getElementById(`vaga-${destaque}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }, [destaque, vagas.length])

  return (
    <div className="space-y-12">
      {/* ---------- Minhas candidaturas ---------- */}
      <section aria-labelledby="titulo-minhas">
        <h2 id="titulo-minhas" className="text-2xl font-extrabold">Minhas candidaturas</h2>
        {candidaturas.carregando ? (
          <p className="mt-4 text-stone-500">Carregando...</p>
        ) : !candidaturas.dados?.length ? (
          <p className="mt-4 rounded-2xl border border-dashed border-areia-200 p-6 text-sm text-stone-500">
            Você ainda não se candidatou a nenhuma vaga. Escolha uma abaixo.
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {candidaturas.dados.map((c) => (
              <MinhaCandidatura key={c.id} candidatura={c} onMudou={candidaturas.recarregar} />
            ))}
          </ul>
        )}
      </section>

      {/* ---------- Vagas abertas ---------- */}
      <section aria-labelledby="titulo-abertas">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="titulo-abertas" className="text-2xl font-extrabold">Vagas abertas</h2>
            <p className="mt-1 text-sm text-stone-500">Veja o que cada vaga exige e compare com o seu perfil.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-medium text-pedra-800">
              <input type="checkbox" className="size-4 accent-ocre-600" checked={soCompativeis} onChange={(e) => setSoCompativeis(e.target.checked)} disabled={!conta.escolaridade} />
              Só as que atendo
            </label>
            <select className="input w-auto py-2" value={setor} onChange={(e) => setSetor(e.target.value)} aria-label="Filtrar por setor">
              <option value="">Todos os setores</option>
              {setores.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {!conta.escolaridade && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Informe sua escolaridade em <Link to="/minha-area/perfil" className="font-semibold underline">Currículo e perfil</Link> para
              ver quais vagas você atende.
            </span>
          </p>
        )}

        {carregando && <p className="mt-6 text-stone-500">Carregando vagas...</p>}
        <ul className="mt-6 space-y-3">
          {filtradas.map((v) => (
            <CartaoVaga
              key={v.id}
              vaga={v}
              candidatura={porVaga.get(v.id)}
              abertaInicial={v.id === destaque}
              onCandidatou={candidaturas.recarregar}
            />
          ))}
        </ul>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function MinhaCandidatura({ candidatura: c, onMudou }) {
  const [saindo, setSaindo] = useState(false)
  const podeDesistir = c.status === 'enviada' || c.status === 'em_analise'

  const desistir = async () => {
    if (!window.confirm(`Retirar sua candidatura para "${c.titulo}"?`)) return
    setSaindo(true)
    try {
      await api(`/conta/me/candidaturas/${c.id}`, { method: 'DELETE' })
      onMudou()
    } catch (err) {
      window.alert(err.message)
      setSaindo(false)
    }
  }

  return (
    <li className="rounded-2xl border border-areia-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold text-pedra-900">{c.titulo}</p>
          <p className="text-xs text-stone-500">
            {c.cidade ? `${c.cidade}/${c.uf}` : 'Diversas unidades'} · enviada em {dataBR(c.criado_em)}
            {!c.ativa && ' · vaga encerrada'}
          </p>
        </div>
        <BadgeStatus status={c.status} />
      </div>
      <div className="mt-4">
        <LinhaDoTempo status={c.status} />
      </div>
      {c.status === 'entrevista' && (
        <p className="mt-4 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-900">O RH vai entrar em contato pelo telefone ou e-mail do seu perfil para marcar a entrevista.</p>
      )}
      {podeDesistir && (
        <button type="button" onClick={desistir} disabled={saindo} className="mt-4 text-xs font-semibold text-stone-500 hover:text-red-600">
          {saindo ? 'Retirando...' : 'Retirar candidatura'}
        </button>
      )}
    </li>
  )
}

/* ------------------------------------------------------------------ */

function CartaoVaga({ vaga: v, candidatura, abertaInicial, onCandidatou }) {
  const { conta } = useConta()
  const [aberta, setAberta] = useState(abertaInicial)
  const [mensagem, setMensagem] = useState('')
  const [estado, setEstado] = useState({ tipo: 'ocioso' })
  const atende = atendeEscolaridade(conta.escolaridade, v.escolaridade)
  const requisitos = (v.requisitos ?? '').split('\n').filter(Boolean)

  const candidatar = async (e) => {
    e.preventDefault()
    setEstado({ tipo: 'enviando' })
    try {
      await api('/conta/me/candidaturas', { method: 'POST', body: { vaga_id: v.id, mensagem } })
      setEstado({ tipo: 'ok' })
      onCandidatou()
    } catch (err) {
      setEstado({ tipo: 'erro', mensagem: err.message })
    }
  }

  return (
    <li id={`vaga-${v.id}`} className={clsx('scroll-mt-28 rounded-2xl border bg-white transition', aberta ? 'border-ocre-300 shadow-lg shadow-ocre-900/5' : 'border-areia-200')}>
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 p-5 text-left sm:p-6">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-bold text-pedra-900 sm:text-xl">{v.titulo}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
            <span className="flex items-center gap-1"><MapPin className="size-4" aria-hidden />{v.cidade ? `${v.cidade}/${v.uf}` : 'Diversas unidades'}</span>
            <span className="flex items-center gap-1"><Briefcase className="size-4" aria-hidden />{v.tipo_contrato}</span>
            <span className="flex items-center gap-1"><Users className="size-4" aria-hidden />{v.quantidade} {v.quantidade === 1 ? 'vaga' : 'vagas'}</span>
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {v.escolaridade && <SeloEscolaridade nivel={v.escolaridade} atende={atende} />}
          {candidatura && <BadgeStatus status={candidatura.status} />}
        </span>
        <ChevronDown className={clsx('size-5 text-stone-400 transition', aberta && 'rotate-180')} aria-hidden />
      </button>

      {aberta && (
        <div className="grid gap-8 border-t border-areia-200 p-5 sm:p-6 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-5">
            <p className="leading-relaxed text-stone-700">{v.descricao}</p>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-areia-50 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"><GraduationCap className="size-4" aria-hidden /> Escolaridade mínima</dt>
                <dd className="mt-1 font-semibold text-pedra-900">{v.escolaridade ?? 'Não exigida'}</dd>
              </div>
              <div className="rounded-xl bg-areia-50 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"><Clock className="size-4" aria-hidden /> Experiência</dt>
                <dd className="mt-1 font-semibold text-pedra-900">{v.experiencia ?? 'Não exigida'}</dd>
              </div>
            </dl>
            {requisitos.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wide text-stone-500 uppercase">Requisitos</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-stone-700">
                  {requisitos.map((r) => (
                    <li key={r} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ocre-600" aria-hidden />{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-areia-50 p-5">
            {candidatura ? (
              <>
                <p className="flex items-center gap-2 font-semibold text-pedra-900"><CircleCheck className="size-5 text-emerald-600" aria-hidden /> Você se candidatou</p>
                <p className="mt-1 text-sm text-stone-500">em {dataBR(candidatura.criado_em)}</p>
                <div className="mt-4"><LinhaDoTempo status={candidatura.status} /></div>
              </>
            ) : !conta.curriculo ? (
              <>
                <p className="flex items-center gap-2 font-semibold text-pedra-900"><FileWarning className="size-5 text-amber-600" aria-hidden /> Falta seu currículo</p>
                <p className="mt-1 text-sm text-stone-600">Envie o PDF uma vez e use em todas as candidaturas.</p>
                <Link to="/minha-area/perfil" className="btn btn-primario mt-4">Enviar currículo</Link>
              </>
            ) : (
              <form onSubmit={candidatar}>
                {atende === false && (
                  <p className="mb-4 flex gap-2 rounded-lg bg-amber-100/60 px-3 py-2 text-xs text-amber-900">
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    Seu perfil informa uma escolaridade abaixo da exigida. Você ainda pode se candidatar, mas o RH vai considerar o requisito.
                  </p>
                )}
                <label htmlFor={`msg-${v.id}`} className="mb-1.5 block text-sm font-semibold text-pedra-900">Mensagem para o RH (opcional)</label>
                <textarea
                  id={`msg-${v.id}`}
                  rows={3}
                  className="input"
                  placeholder="Por que você combina com esta vaga?"
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  maxLength={1000}
                />
                <p className="mt-2 text-xs text-stone-500">Vamos enviar seu currículo ({conta.curriculo.nome_arquivo}) e seu perfil.</p>
                {estado.tipo === 'erro' && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{estado.mensagem}</p>}
                <button type="submit" className="btn btn-primario mt-4 w-full" disabled={estado.tipo === 'enviando'}>
                  {estado.tipo === 'enviando' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                  Candidatar-se
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

function SeloEscolaridade({ nivel, atende }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        atende === true && 'bg-emerald-50 text-emerald-800 ring-emerald-200',
        atende === false && 'bg-amber-50 text-amber-800 ring-amber-200',
        atende === null && 'bg-areia-100 text-stone-600 ring-areia-200',
      )}
      title={atende === true ? 'Sua escolaridade atende' : atende === false ? 'Exige escolaridade maior que a do seu perfil' : undefined}
    >
      {atende === true ? <Check className="size-3.5" aria-hidden /> : <GraduationCap className="size-3.5" aria-hidden />}
      {nivel}
      <span className="sr-only">{atende === true ? '(você atende)' : atende === false ? '(acima do seu nível)' : ''}</span>
    </span>
  )
}
