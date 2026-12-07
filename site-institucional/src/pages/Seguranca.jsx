import { useState } from 'react'
import { Link } from 'react-router'
import clsx from 'clsx'
import {
  ArrowRight, BookOpenCheck, CircleStop, ClipboardCheck, HardHat, Megaphone, ShieldCheck, TrendingDown,
} from 'lucide-react'
import { HeroPagina, TituloSecao } from '../components/Blocos'
import { Seo } from '../components/Seo'
import {
  diasSemAcidentes, EPIS, NORMAS, PROGRAMAS_SEGURANCA, REFERENCIA_SETOR_TF, REGRAS_DE_OURO, TAXA_FREQUENCIA,
} from '../data/conteudo'
import { IMAGENS } from '../data/imagens'
import { useContador } from '../hooks/useContador'

const num = (v, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

export default function Seguranca() {
  const tfAtual = TAXA_FREQUENCIA.at(-1)
  const tfInicial = TAXA_FREQUENCIA[0]
  const reducao = Math.round((1 - tfAtual.valor / tfInicial.valor) * 100)

  return (
    <>
      <Seo
        titulo="Segurança do trabalho"
        descricao="Regras de ouro, EPIs, treinamentos e indicadores: como a Serra Alta protege cada pessoa que trabalha nas nossas minas."
      />
      <HeroPagina
        tag="Segurança do trabalho"
        titulo="Todo mundo volta para casa. Todos os dias."
        texto="Nenhuma tonelada vale mais do que uma vida. Prioridades mudam conforme o dia; valores, não. Por isso segurança é um valor que vem antes de qualquer meta."
        imagem={IMAGENS.seguranca}
      />

      {/* ---------- Indicadores ---------- */}
      <section className="border-b border-areia-200 bg-areia-100">
        <div className="container-site grid grid-cols-2 gap-y-10 py-14 lg:grid-cols-4">
          <Indicador alvo={diasSemAcidentes()} rotulo="dias sem acidente grave" />
          <Indicador alvo={tfAtual.valor} casas={2} rotulo={`taxa de frequência em ${tfAtual.ano}`} />
          <Indicador alvo={92} sufixo=" mil" rotulo="horas de treinamento no ano" />
          <Indicador alvo={100} sufixo="%" rotulo="das tarefas críticas com APR" />
        </div>
      </section>

      {/* ---------- Direito de recusa ---------- */}
      <section className="py-24">
        <div className="container-site grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <TituloSecao
              tag="Direito de recusa"
              titulo="Qualquer pessoa pode parar o trabalho."
              texto="Do estagiário ao diretor, todo colaborador e terceirizado tem o direito e o dever de interromper uma atividade que considere insegura, sem nenhuma punição. A tarefa só recomeça quando o risco for controlado."
            />
            <ul className="mt-8 space-y-4" data-revelar>
              {[
                [CircleStop, 'Pare', 'Interrompa a atividade e afaste as pessoas da área de risco.'],
                [Megaphone, 'Comunique', 'Avise o líder imediato ou o técnico de segurança pelo rádio.'],
                [ClipboardCheck, 'Corrija', 'A equipe revisa a APR e só retoma com os controles no lugar.'],
              ].map(([Icone, titulo, texto]) => (
                <li key={titulo} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ocre-500/10 text-ocre-600">
                    <Icone className="size-5" aria-hidden />
                  </span>
                  <div>
                    <p className="font-display font-bold text-pedra-900">{titulo}</p>
                    <p className="text-sm text-stone-600">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <figure className="relative overflow-hidden rounded-3xl" data-revelar>
            <img
              src={IMAGENS.seguranca.src}
              alt={IMAGENS.seguranca.alt}
              width={IMAGENS.seguranca.largura}
              height={IMAGENS.seguranca.altura}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
            <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-pedra-950/80 px-4 py-2 text-xs font-medium text-stone-200 backdrop-blur">
              <HardHat className="size-4 text-ocre-400" aria-hidden />
              Planejamento da frente de lavra com a equipe de segurança
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- Regras de ouro ---------- */}
      <section className="bg-pedra-900 py-24">
        <div className="container-site">
          <TituloSecao
            claro
            tag="Regras que salvam vidas"
            titulo="Seis regras de ouro, sem exceção."
            texto="Descumprir uma regra de ouro interrompe a atividade na hora, vale para qualquer cargo e para todos os terceirizados."
          />
          <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {REGRAS_DE_OURO.map((r, i) => (
              <li key={r.titulo} className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-6" data-revelar style={{ animationDelay: `${i * 80}ms` }}>
                <span className="font-display text-5xl font-black text-ocre-500/25" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 text-lg font-bold text-white">{r.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-400">{r.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- EPIs + Programas ---------- */}
      <section className="py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <TituloSecao tag="Proteção individual" titulo="EPI certo para cada tarefa." texto="Todos os equipamentos têm Certificado de Aprovação (CA) válido e são trocados sem custo para o colaborador." />
            <ul className="mt-8 divide-y divide-areia-200 rounded-2xl border border-areia-200 bg-white" data-revelar>
              {EPIS.map((e) => (
                <li key={e.nome} className="flex items-start gap-3 px-5 py-3.5">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ocre-600" aria-hidden />
                  <div>
                    <p className="font-semibold text-pedra-900">{e.nome}</p>
                    <p className="text-sm text-stone-500">{e.uso}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <TituloSecao tag="Programas" titulo="Prevenção que faz parte da rotina." />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {PROGRAMAS_SEGURANCA.map((p) => (
                <article key={p.sigla} className="rounded-2xl border border-areia-200 bg-white p-6 transition hover:border-ocre-300" data-revelar>
                  <span className="inline-block rounded-md bg-pedra-900 px-2.5 py-1 font-display text-xs font-bold tracking-wide text-ocre-400">{p.sigla}</span>
                  <h3 className="mt-3 text-lg font-bold">{p.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{p.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Indicador histórico + normas ---------- */}
      <section className="bg-areia-100 py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <TituloSecao
              tag="Resultados"
              titulo={`Taxa de frequência ${reducao}% menor desde ${tfInicial.ano}.`}
              texto="Acidentes com afastamento por milhão de horas trabalhadas, incluindo terceirizados. Quanto menor, melhor."
            />
            <GraficoTF />
          </div>

          <div>
            <TituloSecao tag="Conformidade" titulo="Normas que seguimos à risca." />
            <ul className="mt-8 space-y-3" data-revelar>
              {NORMAS.map((n) => (
                <li key={n.nr} className="flex items-center gap-4 rounded-xl bg-white px-5 py-4">
                  <span className="w-14 shrink-0 font-display font-extrabold text-ocre-600">{n.nr}</span>
                  <span className="text-sm text-stone-700">{n.tema}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex gap-2 text-sm text-stone-500">
              <BookOpenCheck className="size-4 shrink-0" aria-hidden />
              Auditorias internas trimestrais e auditoria externa anual em todas as unidades.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Chamada para o canal de denúncias ---------- */}
      <section className="py-24">
        <div className="container-site">
          <div className="grid items-center gap-8 rounded-3xl bg-pedra-900 p-10 sm:p-14 lg:grid-cols-[1.5fr_auto]" data-revelar>
            <div>
              <p className="tag text-ocre-400">Canal de denúncias</p>
              <h2 className="mt-3 text-3xl font-extrabold text-white">Viu uma situação insegura? Conte para a gente.</h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-stone-400">
                Colaboradores, terceirizados e moradores podem relatar riscos, assédio ou qualquer desvio de conduta, de forma anônima se preferirem.
                Cada relato recebe um protocolo para acompanhar a apuração.
              </p>
            </div>
            <Link to="/canal-de-denuncias" className="btn btn-primario justify-self-start">
              Fazer uma denúncia <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

function Indicador({ alvo, rotulo, casas = 0, sufixo = '' }) {
  const [ref, valor] = useContador(alvo)
  return (
    <div ref={ref} className="text-center lg:text-left">
      <p className="tabular font-display text-4xl font-black text-pedra-900 sm:text-5xl">
        {num(valor, casas)}
        {sufixo}
      </p>
      <p className="mt-1 text-sm text-stone-600">{rotulo}</p>
    </div>
  )
}

/**
 * Gráfico de barras simples em CSS (uma série só, então não precisa de legenda:
 * o título já diz o que é). Valor aparece ao passar o mouse ou focar a barra;
 * primeiro e último anos ficam rotulados direto. Tem visão em tabela.
 */
function GraficoTF() {
  const [tabela, setTabela] = useState(false)
  const maximo = 2 // topo do eixo, um pouco acima do maior valor
  const ultimo = TAXA_FREQUENCIA.length - 1

  return (
    <figure className="mt-10 rounded-2xl bg-white p-6" data-revelar>
      <div className="mb-5 flex items-center justify-between gap-4">
        <figcaption className="flex items-center gap-2 text-sm font-semibold text-pedra-900">
          <TrendingDown className="size-4 text-ocre-600" aria-hidden />
          Taxa de frequência por ano
        </figcaption>
        <div className="flex rounded-full bg-areia-100 p-1 text-xs font-semibold" role="group" aria-label="Forma de visualização">
          {[['Gráfico', false], ['Tabela', true]].map(([rotulo, valor]) => (
            <button
              key={rotulo}
              type="button"
              aria-pressed={tabela === valor}
              onClick={() => setTabela(valor)}
              className={clsx('rounded-full px-3 py-1 transition', tabela === valor ? 'bg-white text-pedra-900 shadow-sm' : 'text-stone-500 hover:text-pedra-900')}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {tabela ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-areia-200 text-left text-xs tracking-wider text-stone-500 uppercase">
              <th className="py-2 font-semibold">Ano</th>
              <th className="py-2 text-right font-semibold">Taxa de frequência</th>
            </tr>
          </thead>
          <tbody>
            {TAXA_FREQUENCIA.map((t) => (
              <tr key={t.ano} className="border-b border-areia-100">
                <td className="py-2">{t.ano}</td>
                <td className="tabular py-2 text-right font-medium">{num(t.valor, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <>
          <div className="relative h-60 pl-9">
            {/* Grade e eixo Y */}
            {[0, 0.5, 1, 1.5, 2].map((v) => (
              <div key={v} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(v / maximo) * 100}%` }} aria-hidden>
                <span className="tabular w-8 -translate-y-px pr-2 text-right text-[11px] text-stone-400">{num(v, 1)}</span>
                <span className={clsx('h-px flex-1', v === 0 ? 'bg-stone-300' : 'bg-areia-100')} />
              </div>
            ))}

            {/* Linha de referência: média do setor */}
            <div className="absolute right-0 left-9 border-t-2 border-dashed border-stone-400" style={{ bottom: `${(REFERENCIA_SETOR_TF / maximo) * 100}%` }} aria-hidden>
              <span className="absolute -top-5 right-0 bg-white pl-1 text-[11px] font-medium text-stone-500">Média do setor: {num(REFERENCIA_SETOR_TF, 2)}</span>
            </div>

            <ul className="relative flex h-full items-end gap-[2px]">
              {TAXA_FREQUENCIA.map((t, i) => (
                <li key={t.ano} className="group relative flex h-full flex-1 items-end justify-center" tabIndex={0} aria-label={`${t.ano}: ${num(t.valor, 2)}`}>
                  <span className="w-3/5 max-w-12 rounded-t bg-ocre-500 transition group-hover:bg-ocre-600 group-focus:bg-ocre-600" style={{ height: `${(t.valor / maximo) * 100}%` }} />
                  {/* Rótulo fixo no primeiro e no último ano; nos outros, só no hover/foco */}
                  <span
                    className={clsx(
                      'tabular pointer-events-none absolute rounded-md px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                      i === 0 || i === ultimo ? 'text-pedra-900' : 'bg-pedra-900 text-white opacity-0 group-hover:opacity-100 group-focus:opacity-100',
                    )}
                    style={{ bottom: `calc(${(t.valor / maximo) * 100}% + 6px)` }}
                  >
                    {num(t.valor, 2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-2 flex gap-[2px] pl-9" aria-hidden>
            {TAXA_FREQUENCIA.map((t) => (
              <span key={t.ano} className="tabular flex-1 text-center text-xs text-stone-500">{t.ano}</span>
            ))}
          </div>
        </>
      )}
    </figure>
  )
}
