import { Link } from 'react-router'
import clsx from 'clsx'
import { ArrowRight, Briefcase, CircleCheck, Circle, FileUser, ShieldAlert, Sparkles } from 'lucide-react'
import { BadgeStatus } from '../../components/StatusCandidatura'
import { useConta } from '../../context/ContaContext'
import { useApi } from '../../hooks/useApi'
import { useDadosConta } from '../../hooks/useDadosConta'
import { atendeEscolaridade } from '../../lib/candidatura'

export default function Resumo() {
  const { conta } = useConta()
  const { dados: candidaturas = [] } = useDadosConta('/conta/me/candidaturas')
  const { dados: denuncias = [] } = useDadosConta('/conta/me/denuncias')
  const { dados: vagas = [] } = useApi('/vagas')

  const jaCandidatou = new Set(candidaturas.map((c) => c.vaga_id))
  const compativeis = vagas.filter((v) => atendeEscolaridade(conta.escolaridade, v.escolaridade) && !jaCandidatou.has(v.id))
  const perfilCompleto = Boolean(conta.telefone && conta.cidade && conta.escolaridade)

  const passos = [
    { feito: true, texto: 'Criar sua conta' },
    { feito: perfilCompleto, texto: 'Completar o perfil (telefone, cidade e escolaridade)', para: '/minha-area/perfil' },
    { feito: Boolean(conta.curriculo), texto: 'Enviar seu currículo em PDF', para: '/minha-area/perfil' },
    { feito: candidaturas.length > 0, texto: 'Candidatar-se a uma vaga', para: '/minha-area/vagas' },
  ]
  const feitos = passos.filter((p) => p.feito).length

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      {/* Primeiros passos */}
      <section className="rounded-3xl border border-areia-200 bg-white p-8" aria-labelledby="passos">
        <div className="flex items-center justify-between gap-4">
          <h2 id="passos" className="text-xl font-bold">Primeiros passos</h2>
          <span className="tabular text-sm font-semibold text-stone-500">{feitos} de {passos.length}</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-areia-100" aria-hidden>
          <div className="h-full rounded-full bg-ocre-500 transition-all" style={{ width: `${(feitos / passos.length) * 100}%` }} />
        </div>
        <ul className="mt-6 space-y-1">
          {passos.map((p) => {
            const Icone = p.feito ? CircleCheck : Circle
            const conteudo = (
              <>
                <Icone className={clsx('size-5 shrink-0', p.feito ? 'text-emerald-600' : 'text-stone-300')} aria-hidden />
                <span className={clsx('flex-1', p.feito ? 'text-stone-500 line-through decoration-stone-300' : 'font-medium text-pedra-900')}>{p.texto}</span>
                {!p.feito && <ArrowRight className="size-4 text-ocre-600" aria-hidden />}
                <span className="sr-only">{p.feito ? '(concluído)' : '(pendente)'}</span>
              </>
            )
            return (
              <li key={p.texto}>
                {p.feito || !p.para ? (
                  <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm">{conteudo}</div>
                ) : (
                  <Link to={p.para} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-areia-50">{conteudo}</Link>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <div className="grid gap-6">
        {/* Vagas compatíveis */}
        <Link to="/minha-area/vagas" className="group relative overflow-hidden rounded-3xl bg-pedra-900 p-8 text-stone-400 transition hover:bg-pedra-800">
          <Sparkles className="size-6 text-ocre-400" aria-hidden />
          <p className="mt-4 font-display text-5xl font-black text-white tabular">{compativeis.length}</p>
          <p className="mt-1 font-semibold text-white">
            {conta.escolaridade ? 'vagas abertas compatíveis com sua escolaridade' : 'vagas abertas para você conferir'}
          </p>
          {!conta.escolaridade && <p className="mt-2 text-sm">Informe sua escolaridade no perfil para ver quais vagas você atende.</p>}
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-ocre-400 transition-all group-hover:gap-2">
            Ver vagas <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>

        <div className="grid gap-6 sm:grid-cols-2">
          <Link to="/minha-area/vagas" className="rounded-3xl border border-areia-200 bg-white p-6 transition hover:border-ocre-300">
            <Briefcase className="size-5 text-ocre-600" aria-hidden />
            <p className="mt-3 font-display text-3xl font-black text-pedra-900 tabular">{candidaturas.length}</p>
            <p className="text-sm text-stone-500">candidatura(s)</p>
            {candidaturas[0] && (
              <div className="mt-3 border-t border-areia-200 pt-3">
                <p className="truncate text-xs text-stone-500">Mais recente: {candidaturas[0].titulo}</p>
                <div className="mt-1.5"><BadgeStatus status={candidaturas[0].status} /></div>
              </div>
            )}
          </Link>
          <Link to="/minha-area/denuncias" className="rounded-3xl border border-areia-200 bg-white p-6 transition hover:border-ocre-300">
            <ShieldAlert className="size-5 text-ocre-600" aria-hidden />
            <p className="mt-3 font-display text-3xl font-black text-pedra-900 tabular">{denuncias.length}</p>
            <p className="text-sm text-stone-500">denúncia(s) no histórico</p>
          </Link>
        </div>

        {!conta.curriculo && (
          <Link to="/minha-area/perfil" className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-ocre-300 bg-ocre-500/5 p-6 transition hover:bg-ocre-500/10">
            <FileUser className="size-8 shrink-0 text-ocre-600" aria-hidden />
            <div>
              <p className="font-semibold text-pedra-900">Envie seu currículo</p>
              <p className="text-sm text-stone-600">É obrigatório para se candidatar às vagas.</p>
            </div>
          </Link>
        )}
      </div>
    </div>
  )
}
