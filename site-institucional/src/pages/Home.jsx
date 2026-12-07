import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Droplets, HardHat, Leaf, Mountain, ShieldAlert, ShieldCheck } from 'lucide-react'
import { CardVaga, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { Topografia } from '../components/Topografia'
import { diasSemAcidentes, NUMEROS, PARCEIROS, PRODUTOS, REGRAS_DE_OURO, TAXA_FREQUENCIA } from '../data/conteudo'
import { IMAGENS } from '../data/imagens'
import { ICONE_AREA, monograma } from '../lib/parceiros'
import { useApi } from '../hooks/useApi'
import { useContador } from '../hooks/useContador'

export default function Home() {
  const { dados: indicadores } = useApi('/indicadores')
  const { dados: vagas } = useApi('/vagas')

  return (
    <>
      <Seo descricao="Mineradora brasileira de ferro, cobre e ouro. Conheça nossas operações, nosso compromisso ambiental e as vagas abertas." />

      {/* ---------- Hero ---------- */}
      <section className="relative flex min-h-[92vh] items-end overflow-hidden bg-pedra-900 pt-32 pb-20 text-stone-300">
        <img
          src={IMAGENS.hero.src}
          alt={IMAGENS.hero.alt}
          width={IMAGENS.hero.largura}
          height={IMAGENS.hero.altura}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover motion-safe:animate-zoom-lento"
        />
        {/* Camadas escuras sobre a foto: garantem contraste do título e do botão */}
        <div className="absolute inset-0 bg-gradient-to-r from-pedra-950/90 via-pedra-950/55 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-pedra-950/90 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-pedra-950/70 to-transparent" aria-hidden />
        <div className="container-site relative">
          <p className="tag text-ocre-400" data-revelar>Desde 1998 · Minas Gerais e Pará</p>
          <h1 className="mt-5 max-w-4xl text-5xl leading-[0.98] font-black tracking-tight text-white sm:text-6xl lg:text-8xl" data-revelar>
            Do subsolo para <span className="text-ocre-500">o desenvolvimento.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-stone-200" data-revelar>
            Somos uma mineradora brasileira de ferro, cobre e ouro, com operações modernas, seguras e comprometidas com as comunidades ao redor.
          </p>
          <div className="mt-10 flex flex-wrap gap-3" data-revelar>
            <Link to="/operacoes" className="btn btn-primario">
              Conheça nossas operações <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link to="/carreiras" className="btn btn-contorno text-white">
              Trabalhe conosco
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Números ---------- */}
      <section className="border-b border-areia-200 bg-areia-100">
        <div className="container-site grid grid-cols-2 gap-y-10 py-14 lg:grid-cols-4">
          <Numero alvo={NUMEROS.anos} rotulo="anos de história" />
          <Numero alvo={NUMEROS.colaboradores} rotulo="colaboradores diretos" />
          <Numero alvo={indicadores ? indicadores.producao12m / 1_000_000 : undefined} casas={1} sufixo=" Mt" rotulo="extraídas nos últimos 12 meses" />
          <Numero alvo={indicadores?.unidades} rotulo="unidades operacionais" />
        </div>
      </section>

      {/* ---------- Produtos ---------- */}
      <section className="py-24">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao tag="O que fazemos" titulo="Três minérios, uma mesma forma de trabalhar." />
            <Link to="/operacoes" className="inline-flex items-center gap-1 text-sm font-semibold text-ocre-600 hover:gap-2 transition-all" data-revelar>
              Ver todas as operações <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            {/* Foto das amostras ao lado dos cards de minério */}
            <figure className="relative min-h-80 overflow-hidden rounded-2xl bg-pedra-900" data-revelar>
              <img
                src={IMAGENS.minerios.src}
                alt={IMAGENS.minerios.alt}
                width={IMAGENS.minerios.largura}
                height={IMAGENS.minerios.altura}
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition duration-700 hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pedra-950/90 to-transparent px-6 pt-16 pb-5 text-sm text-stone-200">
                Amostras de minério de ferro e de cobre das nossas unidades.
              </figcaption>
            </figure>

            <div className="grid gap-4">
              {PRODUTOS.map((p, i) => (
                <article
                  key={p.simbolo}
                  className="group relative flex gap-5 overflow-hidden rounded-2xl bg-pedra-900 p-6 text-stone-400"
                  data-revelar
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <span className="absolute -top-5 -right-1 font-display text-[7rem] leading-none font-black text-white/[0.04] transition group-hover:text-ocre-500/10" aria-hidden>
                    {p.simbolo}
                  </span>
                  <span className="relative flex size-14 shrink-0 items-center justify-center rounded-xl border border-ocre-500/40 font-display text-xl font-bold text-ocre-400">{p.simbolo}</span>
                  <div className="relative">
                    <h3 className="text-xl font-bold text-white">{p.nome}</h3>
                    <p className="mt-2 text-sm leading-relaxed">{p.resumo}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Segurança do trabalho ---------- */}
      <section className="bg-areia-100 py-24">
        <div className="container-site grid items-center gap-14 lg:grid-cols-[1fr_1fr]">
          <figure className="relative order-last overflow-hidden rounded-3xl lg:order-first" data-revelar>
            <img
              src={IMAGENS.seguranca.src}
              alt={IMAGENS.seguranca.alt}
              width={IMAGENS.seguranca.largura}
              height={IMAGENS.seguranca.altura}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute top-4 left-4 rounded-2xl bg-pedra-950/85 px-5 py-4 backdrop-blur">
              <p className="tabular font-display text-4xl font-black text-ocre-400">{diasSemAcidentes().toLocaleString('pt-BR')}</p>
              <p className="text-xs font-medium text-stone-300">dias sem acidente grave</p>
            </div>
          </figure>

          <div>
            <TituloSecao
              tag="Segurança do trabalho"
              titulo="Todo mundo volta para casa. Todos os dias."
              texto={`Regras de ouro, DDS em todo turno e direito de recusa para qualquer pessoa. Em ${TAXA_FREQUENCIA.at(-1).ano}, nossa taxa de frequência de acidentes foi de ${TAXA_FREQUENCIA.at(-1).valor.toLocaleString('pt-BR')}, um terço da média do setor.`}
            />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2" data-revelar>
              {REGRAS_DE_OURO.slice(0, 4).map((r) => (
                <li key={r.titulo} className="flex items-center gap-2 text-sm font-medium text-pedra-800">
                  <ShieldCheck className="size-4 shrink-0 text-ocre-600" aria-hidden /> {r.titulo}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap gap-3" data-revelar>
              <Link to="/seguranca" className="btn btn-primario">
                Nossa cultura de segurança <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to="/canal-de-denuncias" className="btn btn-contorno text-pedra-900 hover:bg-white">
                <ShieldAlert className="size-4" aria-hidden /> Canal de denúncias
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Sustentabilidade ---------- */}
      <section className="bg-pedra-900 py-24">
        <div className="container-site grid items-stretch gap-14 lg:grid-cols-2">
          <div>
            <TituloSecao
              claro
              tag="Compromisso"
              titulo="Minerar hoje sem comprometer o amanhã."
              texto="Reutilizamos a água das plantas, empilhamos o rejeito a seco e recuperamos cada hectare que deixamos de usar. Segurança e meio ambiente entram no planejamento antes da primeira detonação."
            />
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {[
                [Droplets, '85%', 'da água reutilizada'],
                [Leaf, '2 mi', 'de mudas nativas plantadas'],
                [Mountain, '100%', 'do rejeito empilhado a seco'],
                [HardHat, diasSemAcidentes().toLocaleString('pt-BR'), 'dias sem acidentes graves'],
              ].map(([Icone, valor, rotulo]) => (
                <div key={rotulo} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5" data-revelar>
                  <Icone className="size-6 text-ocre-400" aria-hidden />
                  <p className="mt-3 font-display text-3xl font-extrabold text-white">{valor}</p>
                  <p className="mt-1 text-sm text-stone-400">{rotulo}</p>
                </div>
              ))}
            </div>
            <div className="mt-10" data-revelar>
              <Link to="/sustentabilidade" className="btn btn-contorno text-white">
                Relatório de sustentabilidade <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>

          <figure className="relative min-h-96 overflow-hidden rounded-3xl" data-revelar>
            <img
              src={IMAGENS.sustentabilidade.src}
              alt={IMAGENS.sustentabilidade.alt}
              width={IMAGENS.sustentabilidade.largura}
              height={IMAGENS.sustentabilidade.altura}
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-pedra-950/80 px-4 py-2 text-xs font-medium text-stone-200 backdrop-blur">
              <Droplets className="size-4 text-ocre-400" aria-hidden />
              Estação de tratamento e reuso de água
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- Parceiros ---------- */}
      <section className="border-b border-areia-200 py-24">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao
              tag="Parceiros"
              titulo="Juntos com quem cuida do território."
              texto="Instituições de saúde, educação, segurança e meio ambiente que trabalham ao nosso lado nas comunidades."
            />
            <Link to="/parceiros" className="inline-flex items-center gap-1 text-sm font-semibold text-ocre-600 hover:gap-2 transition-all" data-revelar>
              Conheça os parceiros <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PARCEIROS.map(({ area, titulo, itens }) => {
              const Icone = ICONE_AREA[area]
              return (
                <Link key={area} to={`/parceiros#${area}`} className="group rounded-2xl border border-areia-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-ocre-300 hover:shadow-xl hover:shadow-ocre-900/5" data-revelar>
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-pedra-900 text-ocre-400">
                      <Icone className="size-5" aria-hidden />
                    </span>
                    <ArrowUpRight className="size-4 text-stone-300 transition group-hover:text-ocre-600" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{titulo}</h3>
                  <div className="mt-4 flex -space-x-2" aria-hidden>
                    {itens.map((p) => (
                      <span key={p.nome} className="flex size-9 items-center justify-center rounded-full border-2 border-white bg-areia-100 font-display text-[11px] font-black text-ocre-700">
                        {monograma(p.nome)}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-stone-500">{itens.map((p) => p.nome).join(', ')}</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* ---------- Vagas ---------- */}
      <section className="py-24">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao
              tag="Carreiras"
              titulo="Venha construir com a gente."
              texto={indicadores ? `${indicadores.vagasAbertas} vagas abertas agora nas nossas unidades.` : 'Confira as vagas abertas nas nossas unidades.'}
            />
            <Link to="/carreiras" className="inline-flex items-center gap-1 text-sm font-semibold text-ocre-600 hover:gap-2 transition-all" data-revelar>
              Todas as vagas <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {vagas?.slice(0, 3).map((v) => <CardVaga key={v.id} vaga={v} />)}
          </div>
        </div>
      </section>

      {/* ---------- Chamada final ---------- */}
      <section className="pb-24">
        <div className="container-site">
          <div className="relative overflow-hidden rounded-3xl bg-ocre-500 px-8 py-14 sm:px-14" data-revelar>
            <Topografia className="text-white/15" cx={0.9} cy={0.5} curvas={12} />
            <div className="relative flex flex-wrap items-center justify-between gap-8">
              <div className="max-w-xl">
                <h2 className="text-3xl font-extrabold text-white sm:text-4xl">Investidor, fornecedor ou imprensa?</h2>
                <p className="mt-3 text-white/85">Envie sua mensagem. Respondemos em até 2 dias úteis.</p>
              </div>
              <Link to="/contato" className="btn bg-pedra-900 text-white hover:bg-pedra-800">
                Fale conosco <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function Numero({ alvo, rotulo, casas = 0, sufixo = '' }) {
  const [ref, valor] = useContador(alvo)
  return (
    <div ref={ref} className="text-center lg:text-left">
      <p className="tabular font-display text-4xl font-black text-pedra-900 sm:text-5xl">
        {alvo === undefined ? '—' : valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}
        {alvo !== undefined && sufixo}
      </p>
      <p className="mt-1 text-sm text-stone-600">{rotulo}</p>
    </div>
  )
}
