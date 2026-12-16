import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import clsx from 'clsx'
import { ArrowRight, Check, ChevronDown, Clock, GraduationCap, MapPin, Search, UserPlus, Users } from 'lucide-react'
import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { BENEFICIOS } from '../data/conteudo'
import { useConta } from '../context/ContaContext'
import { useApi } from '../hooks/useApi'

export default function Carreiras() {
  const { dados: vagas = [], carregando, erro } = useApi('/vagas')
  const { hash } = useLocation()
  const { conta } = useConta()
  const [aberta, setAberta] = useState(null)
  const [busca, setBusca] = useState('')
  const [setor, setSetor] = useState('')

  // Link vindo da home (/carreiras#vaga-3): abre e rola até a vaga
  useEffect(() => {
    const id = Number(hash.replace('#vaga-', ''))
    if (!id || !vagas.length) return
    setAberta(id)
    requestAnimationFrame(() => document.getElementById(`vaga-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }, [hash, vagas.length])

  const setores = useMemo(() => [...new Set(vagas.map((v) => v.setor))].sort(), [vagas])
  const filtradas = vagas.filter(
    (v) => (!setor || v.setor === setor) && (!busca || `${v.titulo} ${v.cidade ?? ''} ${v.descricao}`.toLowerCase().includes(busca.toLowerCase())),
  )

  return (
    <>
      <Seo titulo="Carreiras" descricao="Vagas abertas na Serra Alta Mineração: operação, manutenção, engenharia, meio ambiente, estágio e trainee." />
      <HeroPagina tag="Carreiras" titulo="Seu próximo desafio pode estar a centenas de metros de profundidade." texto="Buscamos pessoas que levam segurança a sério e querem crescer com a gente." />

      <section className="py-24">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao tag="Vagas abertas" titulo={carregando ? 'Carregando vagas...' : `${vagas.length} oportunidades agora.`} />
            <div className="flex w-full flex-wrap gap-3 sm:w-auto" data-revelar>
              <label className="relative flex-1 sm:w-64">
                <span className="sr-only">Buscar vaga</span>
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
                <input type="search" className="input pl-10" placeholder="Cargo ou cidade" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </label>
              <select className="input w-auto" value={setor} onChange={(e) => setSetor(e.target.value)} aria-label="Filtrar por setor">
                <option value="">Todos os setores</option>
                {setores.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {erro && <p className="mt-10 rounded-xl bg-red-50 p-4 text-red-700">{erro.message}</p>}
          {!carregando && !erro && !filtradas.length && <p className="mt-10 text-stone-500">Nenhuma vaga encontrada com esses filtros.</p>}

          <ul className="mt-10 space-y-3">
            {filtradas.map((v) => {
              const expandida = aberta === v.id
              return (
                <li key={v.id} id={`vaga-${v.id}`} className={clsx('scroll-mt-28 rounded-2xl border bg-white transition', expandida ? 'border-ocre-300 shadow-lg shadow-ocre-900/5' : 'border-areia-200')}>
                  <button
                    type="button"
                    onClick={() => setAberta(expandida ? null : v.id)}
                    aria-expanded={expandida}
                    className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 p-6 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-bold text-pedra-900">{v.titulo}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
                        <span className="flex items-center gap-1"><MapPin className="size-4" aria-hidden />{v.cidade ? `${v.unidade_nome} · ${v.cidade}/${v.uf}` : 'Diversas unidades'}</span>
                        <span>{v.setor}</span>
                        <span className="flex items-center gap-1"><Users className="size-4" aria-hidden />{v.quantidade} {v.quantidade === 1 ? 'vaga' : 'vagas'}</span>
                      </span>
                    </span>
                    {v.escolaridade && (
                      <span className="flex items-center gap-1 rounded-full bg-areia-100 px-3 py-1 text-xs font-semibold text-stone-700">
                        <GraduationCap className="size-3.5" aria-hidden /> {v.escolaridade}
                      </span>
                    )}
                    <span className="rounded-full bg-ocre-500/10 px-3 py-1 text-xs font-semibold text-ocre-700">{v.tipo_contrato}</span>
                    <ChevronDown className={clsx('size-5 text-stone-400 transition', expandida && 'rotate-180')} aria-hidden />
                  </button>

                  {expandida && (
                    <div className="grid gap-8 border-t border-areia-200 p-6 md:grid-cols-[1.4fr_1fr]">
                      <div>
                        <h3 className="text-sm font-bold tracking-wide text-stone-500 uppercase">Sobre a vaga</h3>
                        <p className="mt-2 leading-relaxed text-stone-700">{v.descricao}</p>
                        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-areia-50 p-4">
                            <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"><GraduationCap className="size-4" aria-hidden /> Escolaridade mínima</dt>
                            <dd className="mt-1 font-semibold text-pedra-900">{v.escolaridade ?? 'Não exigida'}</dd>
                          </div>
                          <div className="rounded-xl bg-areia-50 p-4">
                            <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"><Clock className="size-4" aria-hidden /> Experiência</dt>
                            <dd className="mt-1 font-semibold text-pedra-900">{v.experiencia ?? 'Não exigida'}</dd>
                          </div>
                        </dl>
                      </div>
                      <div>
                        {v.requisitos && (
                          <>
                            <h3 className="text-sm font-bold tracking-wide text-stone-500 uppercase">Requisitos</h3>
                            <ul className="mt-2 space-y-1.5 text-sm text-stone-700">
                              {v.requisitos.split('\n').filter(Boolean).map((r) => (
                                <li key={r} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ocre-600" aria-hidden />{r}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        {/* Candidatura com currículo acontece na área do candidato (pede login se preciso) */}
                        <Link
                          to={conta ? `/minha-area/vagas?vaga=${v.id}` : `/entrar?modo=cadastro&voltar=${encodeURIComponent(`/minha-area/vagas?vaga=${v.id}`)}`}
                          className="btn btn-primario mt-6"
                        >
                          Candidatar-se <ArrowRight className="size-4" aria-hidden />
                        </Link>
                        {!conta && <p className="mt-2 text-xs text-stone-500">Crie sua conta grátis e envie o currículo em PDF.</p>}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {!conta && (
        <section className="pb-24">
          <div className="container-site">
            <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-areia-200 bg-white p-8 sm:p-10" data-revelar>
              <div className="max-w-xl">
                <p className="tag">Área do candidato</p>
                <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Cadastre seu currículo uma vez e acompanhe cada etapa.</h2>
                <p className="mt-2 text-stone-600">Veja quais vagas combinam com a sua escolaridade e receba o status de cada candidatura.</p>
              </div>
              <Link to="/entrar?modo=cadastro" className="btn btn-primario">
                <UserPlus className="size-4" aria-hidden /> Criar minha conta
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="bg-pedra-900 py-24">
        <div className="container-site grid gap-12 lg:grid-cols-2">
          <TituloSecao claro tag="Benefícios" titulo="Cuidamos de quem cuida da operação." />
          <ul className="grid gap-3 sm:grid-cols-2">
            {BENEFICIOS.map((b) => (
              <li key={b} className="flex gap-3 rounded-xl border border-white/10 p-4 text-sm text-stone-300" data-revelar>
                <Check className="size-5 shrink-0 text-ocre-400" aria-hidden />{b}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
