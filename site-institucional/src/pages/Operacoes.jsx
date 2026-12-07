import { CalendarDays, Check, Factory, MapPin } from 'lucide-react'
import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { ETAPAS, MINERIO_NOME, PRODUTOS } from '../data/conteudo'
import { IMAGENS } from '../data/imagens'
import { useApi } from '../hooks/useApi'

const SIMBOLO = { ferro: 'Fe', cobre: 'Cu', ouro: 'Au' }

export default function Operacoes() {
  const { dados: unidades, carregando, erro } = useApi('/unidades')

  return (
    <>
      <Seo titulo="Operações" descricao="Nossas unidades de minério de ferro, cobre e ouro em Minas Gerais e no Pará." />
      <HeroPagina
        tag="Operações"
        titulo="Quatro unidades, um padrão de excelência."
        texto="Da pesquisa geológica ao embarque, controlamos cada etapa para entregar minério com qualidade constante e rastreável."
        imagem={IMAGENS.frota}
      />

      {/* Produtos */}
      <section className="py-24">
        <div className="container-site">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <TituloSecao
              tag="Produtos"
              titulo="O que entregamos ao mercado."
              texto="Ferro, cobre e ouro com especificação controlada em laboratório próprio, lote a lote, da frente de lavra até o cliente."
            />
            <figure className="overflow-hidden rounded-2xl" data-revelar>
              <img
                src={IMAGENS.minerios.src}
                alt={IMAGENS.minerios.alt}
                width={IMAGENS.minerios.largura}
                height={IMAGENS.minerios.altura}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </figure>
          </div>
          <div className="mt-12 space-y-5">
            {PRODUTOS.map((p) => (
              <article key={p.simbolo} className="grid gap-6 rounded-2xl border border-areia-200 bg-white p-8 md:grid-cols-[auto_1.2fr_1fr] md:items-center" data-revelar>
                <span className="flex size-20 items-center justify-center rounded-2xl bg-pedra-900 font-display text-3xl font-black text-ocre-400">{p.simbolo}</span>
                <div>
                  <h3 className="text-2xl font-bold">{p.nome}</h3>
                  <p className="mt-2 text-stone-600">{p.resumo}</p>
                </div>
                <ul className="space-y-2 text-sm text-stone-700">
                  {p.detalhes.map((d) => (
                    <li key={d} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ocre-600" aria-hidden />{d}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Unidades (dados vindos da API) */}
      <section className="bg-pedra-900 py-24">
        <div className="container-site">
          <TituloSecao claro tag="Unidades" titulo="Onde estamos." />
          {carregando && <p className="mt-10 text-stone-400">Carregando unidades...</p>}
          {erro && <p className="mt-10 text-red-300">{erro.message}</p>}
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {unidades?.map((u) => (
              <article key={u.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-stone-400" data-revelar>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-bold text-white">{u.nome}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm"><MapPin className="size-4 text-ocre-500" aria-hidden />{u.cidade}/{u.uf}</p>
                  </div>
                  <span className="rounded-lg border border-ocre-500/40 px-2.5 py-1 font-display text-sm font-bold text-ocre-400" title={MINERIO_NOME[u.minerio]}>
                    {SIMBOLO[u.minerio]}
                  </span>
                </div>
                <p className="mt-5 leading-relaxed">{u.descricao}</p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-5 text-sm">
                  <div>
                    <dt className="flex items-center gap-1 text-xs text-stone-500"><Factory className="size-3.5" aria-hidden />Lavra</dt>
                    <dd className="mt-1 font-semibold text-white">{u.tipo_lavra}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 text-xs text-stone-500"><CalendarDays className="size-3.5" aria-hidden />Desde</dt>
                    <dd className="mt-1 font-semibold text-white">{u.inicio_operacao}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-stone-500">Capacidade</dt>
                    <dd className="tabular mt-1 font-semibold text-white">{(u.capacidade_anual_t / 1_000_000).toLocaleString('pt-BR')} Mt/ano</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Processo */}
      <section className="py-24">
        <div className="container-site">
          <TituloSecao tag="Processo" titulo="Do subsolo ao porto." centro />
          <ol className="mt-14 grid gap-6 md:grid-cols-4">
            {ETAPAS.map((e, i) => (
              <li key={e.titulo} className="relative" data-revelar style={{ animationDelay: `${i * 120}ms` }}>
                <span className="font-display text-6xl font-black text-areia-200">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="-mt-4 text-xl font-bold">{e.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{e.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}
