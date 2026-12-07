import { Link } from 'react-router'
import { ArrowRight, Info, MapPin } from 'lucide-react'
import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { PARCEIROS } from '../data/conteudo'
import { ICONE_AREA, monograma } from '../lib/parceiros'

export default function Parceiros() {
  const total = PARCEIROS.reduce((soma, a) => soma + a.itens.length, 0)

  return (
    <>
      <Seo titulo="Parceiros" descricao="Instituições de saúde, educação, segurança e meio ambiente que trabalham ao lado da Serra Alta nas comunidades." />
      <HeroPagina
        tag="Parceiros"
        titulo="Ninguém transforma um território sozinho."
        texto={`${total} instituições de saúde, educação, segurança e meio ambiente trabalham com a gente nas cidades onde operamos.`}
      />

      {/* Atalhos para cada área */}
      <nav className="sticky top-18 z-30 border-b border-areia-200 bg-areia-50/95 backdrop-blur" aria-label="Áreas de parceria">
        <ul className="container-site flex gap-2 overflow-x-auto py-3">
          {PARCEIROS.map(({ area, titulo }) => {
            const Icone = ICONE_AREA[area]
            return (
              <li key={area}>
                <a href={`#${area}`} className="flex items-center gap-2 rounded-full border border-areia-200 bg-white px-4 py-2 text-sm font-semibold whitespace-nowrap text-pedra-800 transition hover:border-ocre-400 hover:text-ocre-700">
                  <Icone className="size-4 text-ocre-600" aria-hidden /> {titulo}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {PARCEIROS.map(({ area, titulo, texto, itens }, i) => {
        const Icone = ICONE_AREA[area]
        return (
          <section key={area} id={area} className={`scroll-mt-36 py-20 ${i % 2 ? 'bg-areia-100' : ''}`}>
            <div className="container-site">
              <div className="flex flex-col items-start gap-5 sm:flex-row" data-revelar>
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-pedra-900 text-ocre-400">
                  <Icone className="size-7" aria-hidden />
                </span>
                <TituloSecao tag={`Parceiros · ${titulo}`} titulo={texto} />
              </div>

              <div className="mt-10 grid gap-5 md:grid-cols-3">
                {itens.map((p) => (
                  <article key={p.nome} className="flex flex-col rounded-2xl border border-areia-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-ocre-900/5" data-revelar>
                    <div className="flex items-center gap-4">
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-ocre-500/30 bg-areia-50 font-display text-lg font-black text-ocre-700" aria-hidden>
                        {monograma(p.nome)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-lg leading-snug font-bold">{p.nome}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
                          <MapPin className="size-3.5" aria-hidden /> {p.cidade}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-stone-600">{p.descricao}</p>
                    <p className="mt-5 border-t border-areia-200 pt-4 font-display text-xl font-extrabold text-pedra-900">{p.destaque}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )
      })}

      <section className="py-24">
        <div className="container-site">
          <p className="mb-6 flex items-start gap-2 text-sm text-stone-500">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            As instituições desta página são fictícias, assim como a própria Serra Alta Mineração.
          </p>
          <div className="grid items-center gap-8 rounded-3xl bg-pedra-900 p-10 sm:p-14 lg:grid-cols-[1.5fr_auto]" data-revelar>
            <div>
              <p className="tag text-ocre-400">Seja parceiro</p>
              <h2 className="mt-3 text-3xl font-extrabold text-white">Tem um projeto para a sua comunidade?</h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-stone-400">
                Avaliamos propostas de organizações que atuam nos municípios onde estamos presentes. Conte o que você faz e como podemos ajudar.
              </p>
            </div>
            <Link to="/contato?assunto=Comunidade" className="btn btn-primario justify-self-start">
              Enviar proposta <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
