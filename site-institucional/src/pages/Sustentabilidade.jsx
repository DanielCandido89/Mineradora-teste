import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { COMPROMISSOS, INDICADORES_ESG } from '../data/conteudo'
import { IMAGENS } from '../data/imagens'

export default function Sustentabilidade() {
  return (
    <>
      <Seo titulo="Sustentabilidade" descricao="Água, rejeito, clima, biodiversidade e comunidades: como a Serra Alta minera com responsabilidade." />
      <HeroPagina
        tag="Sustentabilidade"
        titulo="Mineração é temporária. O território é para sempre."
        texto="Planejamos o fechamento de cada mina desde o primeiro dia e medimos nosso impacto com indicadores públicos."
        imagem={IMAGENS.sustentabilidade}
      />

      <section className="py-24">
        <div className="container-site grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {INDICADORES_ESG.map((i) => (
            <div key={i.rotulo} className="rounded-2xl border border-areia-200 bg-white p-7" data-revelar>
              <p className="font-display text-5xl font-black text-ocre-600">{i.valor}</p>
              <p className="mt-1 font-semibold text-pedra-900">{i.rotulo}</p>
              <p className="mt-3 text-sm leading-relaxed text-stone-600">{i.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-areia-100 py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1fr_1.5fr]">
          <TituloSecao
            tag="Compromissos"
            titulo="Metas que acompanhamos de perto."
            texto="Os indicadores ambientais e sociais fazem parte da remuneração variável de toda a liderança."
          />
          <div className="space-y-4">
            {COMPROMISSOS.map((c) => (
              <div key={c.titulo} className="rounded-2xl bg-white p-7" data-revelar>
                <h3 className="text-xl font-bold">{c.titulo}</h3>
                <p className="mt-2 text-stone-600">{c.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container-site">
          <div className="rounded-3xl bg-pedra-900 p-10 text-stone-400 sm:p-14" data-revelar>
            <p className="tag text-ocre-400">Segurança de barragens</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-extrabold text-white">Rejeito filtrado e empilhado a seco desde 2021.</h2>
            <p className="mt-4 max-w-2xl leading-relaxed">
              Nossas estruturas antigas foram descaracterizadas e o rejeito novo passa por filtros-prensa antes de ser empilhado
              em camadas compactadas. Isso elimina a necessidade de novas barragens e reduz o consumo de água.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
