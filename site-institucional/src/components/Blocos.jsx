import { Link } from 'react-router'
import { ArrowRight, Briefcase, MapPin } from 'lucide-react'
import { Topografia } from './Topografia'

/**
 * Cabeçalho escuro das páginas internas.
 * imagem (opcional): { src, alt } de data/imagens.js. Sem ela, usa o fundo topográfico.
 */
export function HeroPagina({ tag, titulo, texto, imagem }) {
  return (
    <section className={`relative overflow-hidden bg-pedra-900 text-stone-300 ${imagem ? 'pt-44 pb-28' : 'pt-36 pb-20'}`}>
      {imagem ? (
        <>
          <img
            src={imagem.src}
            alt={imagem.alt}
            width={imagem.largura}
            height={imagem.altura}
            fetchPriority="high"
            style={{ objectPosition: imagem.posicao }}
            className="absolute inset-0 size-full object-cover motion-safe:animate-zoom-lento"
          />
          {/* Escurece a foto atrás do texto para manter a leitura */}
          <div className="absolute inset-0 bg-gradient-to-r from-pedra-950/90 via-pedra-950/65 to-pedra-950/20" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-pedra-950/60 to-transparent" aria-hidden />
        </>
      ) : (
        <Topografia className="text-white/[0.07]" cx={0.85} cy={0.3} />
      )}
      <div className="container-site relative">
        <p className="tag text-ocre-400" data-revelar>{tag}</p>
        <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] font-extrabold text-white sm:text-5xl lg:text-6xl" data-revelar>
          {titulo}
        </h1>
        {texto && (
          <p className={`mt-6 max-w-2xl text-lg ${imagem ? 'text-stone-200' : 'text-stone-400'}`} data-revelar>
            {texto}
          </p>
        )}
      </div>
    </section>
  )
}

export function TituloSecao({ tag, titulo, texto, centro = false, claro = false }) {
  return (
    <div className={centro ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} data-revelar>
      <p className={`tag ${claro ? 'text-ocre-400' : ''}`}>{tag}</p>
      <h2 className={`mt-3 text-3xl leading-tight font-extrabold sm:text-4xl ${claro ? 'text-white' : ''}`}>{titulo}</h2>
      {texto && <p className={`mt-4 text-base leading-relaxed ${claro ? 'text-stone-400' : 'text-stone-600'}`}>{texto}</p>}
    </div>
  )
}

export function CardVaga({ vaga }) {
  return (
    <article className="group flex flex-col rounded-2xl border border-areia-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-ocre-300 hover:shadow-xl hover:shadow-ocre-900/5" data-revelar>
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-ocre-500/10 px-2.5 py-1 text-ocre-700">{vaga.tipo_contrato}</span>
        <span className="rounded-full bg-areia-100 px-2.5 py-1 text-stone-600">{vaga.setor}</span>
      </div>
      <h3 className="mt-4 text-xl font-bold">{vaga.titulo}</h3>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-500">
        {vaga.cidade ? <MapPin className="size-4" aria-hidden /> : <Briefcase className="size-4" aria-hidden />}
        {vaga.cidade ? `${vaga.cidade}/${vaga.uf}` : 'Diversas unidades'}
      </p>
      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-stone-600">{vaga.descricao}</p>
      <Link to={`/carreiras#vaga-${vaga.id}`} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-ocre-600 group-hover:gap-2 transition-all">
        Ver vaga <ArrowRight className="size-4" aria-hidden />
      </Link>
    </article>
  )
}
