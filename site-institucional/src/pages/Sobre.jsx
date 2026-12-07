import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import { HISTORIA, LIDERANCA, VALORES } from '../data/conteudo'

export default function Sobre() {
  return (
    <>
      <Seo titulo="Sobre nós" descricao="História, missão, valores e liderança da Serra Alta Mineração." />
      <HeroPagina
        tag="Quem somos"
        titulo="Uma empresa construída sobre rocha firme."
        texto="A Serra Alta nasceu no interior de Minas Gerais e hoje opera quatro unidades entre MG e PA, da pesquisa geológica ao beneficiamento."
      />

      {/* Missão / visão */}
      <section className="py-24">
        <div className="container-site grid gap-6 md:grid-cols-3">
          {[
            ['Missão', 'Transformar recursos minerais em prosperidade compartilhada, com segurança e respeito ao território.'],
            ['Visão', 'Ser referência nacional em mineração responsável até 2030.'],
            ['Propósito', 'Fornecer a matéria-prima da infraestrutura, da energia e da tecnologia que o país precisa.'],
          ].map(([titulo, texto]) => (
            <div key={titulo} className="rounded-2xl border border-areia-200 bg-white p-8" data-revelar>
              <p className="tag">{titulo}</p>
              <p className="mt-4 font-display text-xl leading-snug font-semibold text-pedra-900">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Linha do tempo */}
      <section className="bg-areia-100 py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1fr_1.6fr]">
          <TituloSecao tag="Nossa história" titulo="Mais de duas décadas de evolução." texto="Cada nova unidade trouxe novas tecnologias e um compromisso maior com quem vive perto de nós." />
          <ol className="relative border-l-2 border-areia-200 pl-8">
            {HISTORIA.map((h) => (
              <li key={h.ano} className="relative pb-10 last:pb-0" data-revelar>
                <span className="absolute top-1.5 -left-[41px] size-4 rounded-full border-4 border-areia-100 bg-ocre-500" aria-hidden />
                <p className="font-display text-2xl font-black text-ocre-600">{h.ano}</p>
                <p className="mt-1 text-stone-700">{h.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Valores */}
      <section className="py-24">
        <div className="container-site">
          <TituloSecao tag="Valores" titulo="O que não negociamos." centro />
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-areia-200 bg-areia-200 sm:grid-cols-2">
            {VALORES.map((v, i) => (
              <div key={v.titulo} className="bg-white p-8" data-revelar>
                <p className="font-display text-sm font-bold text-ocre-600">0{i + 1}</p>
                <h3 className="mt-2 text-xl font-bold">{v.titulo}</h3>
                <p className="mt-2 text-stone-600">{v.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Liderança */}
      <section className="pb-24">
        <div className="container-site">
          <TituloSecao tag="Liderança" titulo="Diretoria executiva." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {LIDERANCA.map((p) => (
              <div key={p.nome} className="rounded-2xl bg-pedra-900 p-6" data-revelar>
                <span className="flex size-16 items-center justify-center rounded-full bg-ocre-500/15 font-display text-xl font-bold text-ocre-400">
                  {p.nome.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                </span>
                <p className="mt-5 font-display text-lg font-bold text-white">{p.nome}</p>
                <p className="text-sm text-stone-400">{p.cargo}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
