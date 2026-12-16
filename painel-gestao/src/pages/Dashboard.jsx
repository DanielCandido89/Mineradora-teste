import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { ArrowRight, Briefcase, Cog, Mail, Mountain, ShieldAlert, TrendingUp, Users, Wallet } from 'lucide-react'
import { MINERIOS } from '@serra-alta/shared'
import { ChartCard, Legenda } from '../components/charts/ChartCard'
import { ChartTooltip } from '../components/charts/ChartTooltip'
import { corDaUnidade, cursorBarra, cursorLinha, eixo, grade, SERIES } from '../components/charts/tema'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { Carregando, Erro } from '../components/ui/Estados'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { brl, brlCompacto, data as fmtData, hojeISO, mesCurto, mesLongo, numero, pct, toneladas } from '../lib/format'
import { statusEquipamento } from '../lib/status'

export default function Dashboard() {
  const { usuario } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['/dashboard'], queryFn: () => api('/dashboard') })

  if (isLoading) return <Carregando />
  if (error) return <Erro erro={error} onTentarNovamente={refetch} />

  const { financeiro, operacoes, pessoas, site } = data
  const saudacao = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite'

  return (
    <>
      <PageHeader
        titulo={`${saudacao}, ${usuario.nome.split(' ')[0]}`}
        descricao={`Comparações usam o último mês fechado (${mesLongo(data.meses.at(-2))})`}
      />

      {/* ---------- Indicadores ---------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {financeiro && (
          <>
            <StatCard
              rotulo={`Receita · ${mesCurto(financeiro.mesFechado.mes)}`}
              valor={brlCompacto(financeiro.mesFechado.receitas)}
              variacao={financeiro.mesFechado.variacaoReceitas}
              detalhe="vs. mês anterior"
              icone={Wallet}
            />
            <StatCard
              rotulo={`Lucro · ${mesCurto(financeiro.mesFechado.mes)}`}
              valor={brlCompacto(financeiro.mesFechado.lucro)}
              variacao={financeiro.mesFechado.variacaoLucro}
              detalhe={`margem de ${pct(financeiro.mesFechado.margem)}`}
              icone={TrendingUp}
            />
          </>
        )}
        {operacoes && (
          <>
            <StatCard
              rotulo={`Produção · ${mesCurto(operacoes.mesFechado.mes)}`}
              valor={toneladas(operacoes.mesFechado.toneladas)}
              variacao={operacoes.mesFechado.variacao}
              detalhe="minério bruto (ROM)"
              icone={Mountain}
            />
            <StatCard
              rotulo="Frota operando"
              valor={`${operacoes.equipamentos.operando}/${operacoes.equipamentos.total}`}
              detalhe={`${operacoes.equipamentos.manutencao} em manutenção · ${operacoes.equipamentos.atrasadas} com revisão atrasada`}
              icone={Cog}
            />
          </>
        )}
        {pessoas && (
          <>
            <StatCard rotulo="Quadro de pessoal" valor={numero(pessoas.quadro)} detalhe={`${pessoas.ativos} em atividade · folha ${brlCompacto(pessoas.folhaMensal)}/mês`} icone={Users} />
            <StatCard rotulo="Mensagens não lidas" valor={numero(pessoas.mensagensNaoLidas)} detalhe={`${pessoas.vagasAbertas} vagas abertas no site`} icone={Mail} />
          </>
        )}
      </div>

      {/* ---------- Financeiro ---------- */}
      {financeiro && (
        <div className="mt-6 grid gap-4 xl:grid-cols-5">
          {/* O último item da série é o mês em andamento: fica fora dos gráficos para não parecer uma queda */}
          <GraficoFinanceiro serie={financeiro.serie.slice(0, -1)} className="xl:col-span-3" />
          <GraficoDespesas dados={financeiro.despesasPorCategoria} className="xl:col-span-2" />
        </div>
      )}

      {/* ---------- Operações ---------- */}
      {operacoes && (
        <div className="mt-4 grid gap-4 xl:grid-cols-5">
          <GraficoProducao unidades={operacoes.unidades} serie={operacoes.serie.slice(0, -1)} className="xl:col-span-3" />
          <ProximasManutencoes itens={operacoes.proximasManutencoes} className="xl:col-span-2" />
        </div>
      )}

      {/* ---------- Pessoas e lançamentos ---------- */}
      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        {financeiro && <UltimosLancamentos itens={financeiro.ultimosLancamentos} className="xl:col-span-3" />}
        {pessoas && <PessoasPorSetor dados={pessoas.porSetor} className={financeiro ? 'xl:col-span-2' : 'xl:col-span-5'} />}
      </div>

      {/* ---------- Atividade do site ---------- */}
      {site && (
        <div className="mt-4 grid gap-4 xl:grid-cols-5">
          <GraficoAtividadeSite semanas={site.semanas} className="xl:col-span-3" />
          <PendenciasSite site={site} className="xl:col-span-2" />
        </div>
      )}
    </>
  )
}

// ======================================================================

function GraficoFinanceiro({ serie, className }) {
  const linhas = [
    { chave: 'receitas', nome: 'Receitas', cor: SERIES[0] },
    { chave: 'despesas', nome: 'Despesas', cor: SERIES[1] },
    { chave: 'lucro', nome: 'Lucro', cor: SERIES[2] },
  ]
  return (
    <ChartCard
      className={className}
      titulo="Receitas, despesas e lucro"
      descricao="Valores mensais em R$ · últimos 12 meses fechados"
      legenda={<Legenda itens={linhas.map((l) => ({ nome: l.nome, cor: l.cor }))} />}
      tabela={{
        colunas: [
          { titulo: 'Mês', valor: (l) => mesCurto(l.mes) },
          ...linhas.map((l) => ({ titulo: l.nome, valor: (r) => brl(r[l.chave]), alinhar: 'right' })),
        ],
        linhas: serie,
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={serie} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...grade} />
          <XAxis dataKey="mes" tickFormatter={mesCurto} {...eixo} />
          <YAxis tickFormatter={brlCompacto} width={80} {...eixo} />
          <Tooltip cursor={cursorLinha} content={<ChartTooltip formatarValor={brl} formatarRotulo={mesLongo} />} />
          {linhas.map((l) => (
            <Line
              key={l.chave}
              type="monotone"
              isAnimationActive={false}
              dataKey={l.chave}
              name={l.nome}
              stroke={l.cor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function GraficoDespesas({ dados, className }) {
  return (
    <ChartCard
      className={className}
      titulo="Despesas por categoria"
      descricao="Acumulado dos últimos 12 meses fechados"
      tabela={{
        colunas: [
          { titulo: 'Categoria', valor: (l) => l.categoria },
          { titulo: 'Valor', valor: (l) => brl(l.valor), alinhar: 'right' },
        ],
        linhas: dados,
      }}
    >
      <ResponsiveContainer width="100%" height={Math.max(220, dados.length * 34)}>
        <BarChart data={dados} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }} barCategoryGap={6}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="categoria" width={150} {...eixo} tick={{ ...eixo.tick, fontSize: 11 }} />
          <Tooltip cursor={cursorBarra} content={<ChartTooltip formatarValor={brl} />} />
          <Bar isAnimationActive={false} dataKey="valor" name="Despesa" fill={SERIES[1]} radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList dataKey="valor" position="right" formatter={brlCompacto} className="fill-stone-600 text-[11px]" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function GraficoProducao({ unidades, serie, className }) {
  return (
    <ChartCard
      className={className}
      titulo="Produção mensal por unidade"
      descricao="Toneladas de minério bruto extraído · últimos 12 meses fechados"
      legenda={<Legenda itens={unidades.map((u) => ({ nome: `${u.nome} (${MINERIOS[u.minerio].simbolo})`, cor: corDaUnidade(u.id) }))} />}
      tabela={{
        colunas: [
          { titulo: 'Mês', valor: (l) => mesCurto(l.mes) },
          ...unidades.map((u) => ({ titulo: u.nome, valor: (l) => numero(l[`u${u.id}`]), alinhar: 'right' })),
          { titulo: 'Total', valor: (l) => numero(l.total), alinhar: 'right' },
        ],
        linhas: serie,
      }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={serie} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid {...grade} />
          <XAxis dataKey="mes" tickFormatter={mesCurto} {...eixo} />
          <YAxis tickFormatter={(v) => toneladas(v)} width={78} {...eixo} />
          <Tooltip cursor={cursorBarra} content={<ChartTooltip formatarValor={(v) => `${numero(v)} t`} formatarRotulo={mesLongo} total />} />
          {unidades.map((u, i) => (
            <Bar
              key={u.id}
              dataKey={`u${u.id}`}
              name={u.nome}
              stackId="producao"
              isAnimationActive={false}
              fill={corDaUnidade(u.id)}
              stroke="#fff"
              strokeWidth={1.5}
              radius={i === unidades.length - 1 ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function ProximasManutencoes({ itens, className }) {
  const hoje = hojeISO()
  return (
    <section className={`card p-5 ${className}`}>
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">Próximas manutenções</h2>
        <Link to="/equipamentos" className="flex items-center gap-1 text-xs font-medium text-ocre-600 hover:underline">
          Ver frota <ArrowRight className="size-3" />
        </Link>
      </header>
      <ul className="divide-y divide-stone-100">
        {itens.map((e) => {
          const atrasada = e.proxima_manutencao < hoje
          return (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  <span className="font-mono text-xs text-stone-500">{e.codigo}</span> {e.nome}
                </p>
                <p className="truncate text-xs text-stone-500">{e.unidade_nome}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className={`tabular text-xs font-semibold ${atrasada ? 'text-red-700' : 'text-stone-700'}`}>
                  {atrasada && 'Atrasada · '}
                  {fmtData(e.proxima_manutencao)}
                </span>
                <StatusBadge mapa={statusEquipamento} valor={e.status} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function UltimosLancamentos({ itens, className }) {
  return (
    <section className={`card p-5 ${className}`}>
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">Últimos lançamentos</h2>
        <Link to="/financeiro" className="flex items-center gap-1 text-xs font-medium text-ocre-600 hover:underline">
          Ver todos <ArrowRight className="size-3" />
        </Link>
      </header>
      <ul className="divide-y divide-stone-100">
        {itens.map((l) => (
          <li key={l.id} className="flex items-center justify-between gap-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{l.descricao}</p>
              <p className="text-xs text-stone-500">
                {fmtData(l.data)} · {l.categoria}
              </p>
            </div>
            <span className={`tabular shrink-0 text-sm font-semibold ${l.tipo === 'receita' ? 'text-emerald-700' : 'text-stone-700'}`}>
              {l.tipo === 'receita' ? '+' : '−'} {brl(l.valor)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// "2026-12-14" → "14/12"; a última semana é a atual, ainda em andamento
const rotuloSemana = (semana, i, total) => (i === total - 1 ? 'Esta semana' : `${semana.slice(8, 10)}/${semana.slice(5, 7)}`)

function GraficoAtividadeSite({ semanas, className }) {
  // A cor segue o assunto (mensagens sempre azul, candidaturas sempre laranja), mesmo se uma delas faltar
  const series = [
    { chave: 'mensagens', nome: 'Mensagens de contato', cor: SERIES[0] },
    { chave: 'candidaturas', nome: 'Candidaturas', cor: SERIES[1] },
  ].filter((s) => s.chave in (semanas[0] ?? {}))

  const dados = semanas.map((s, i) => ({ ...s, rotulo: rotuloSemana(s.semana, i, semanas.length) }))
  const plural = (v) => `${v} ${v === 1 ? 'recebida' : 'recebidas'}`

  return (
    <ChartCard
      className={className}
      titulo="Atividade do site"
      descricao="Recebidas por semana (de segunda a domingo) · últimas 8 semanas"
      legenda={series.length > 1 && <Legenda itens={series.map((s) => ({ nome: s.nome, cor: s.cor }))} />}
      tabela={{
        colunas: [
          { titulo: 'Semana', valor: (l) => (l.rotulo === 'Esta semana' ? l.rotulo : `Semana de ${l.rotulo}`) },
          ...series.map((s) => ({ titulo: s.nome, valor: (l) => numero(l[s.chave]), alinhar: 'right' })),
        ],
        linhas: dados,
      }}
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={dados} margin={{ top: 16, right: 12, left: 0, bottom: 0 }} barCategoryGap="24%" barGap={2}>
          <CartesianGrid {...grade} />
          <XAxis dataKey="rotulo" {...eixo} />
          <YAxis allowDecimals={false} width={32} {...eixo} />
          <Tooltip cursor={cursorBarra} content={<ChartTooltip formatarValor={plural} formatarRotulo={(r) => (r === 'Esta semana' ? r : `Semana de ${r}`)} />} />
          {series.map((s) => (
            <Bar key={s.chave} dataKey={s.chave} name={s.nome} fill={s.cor} isAnimationActive={false} radius={[4, 4, 0, 0]} maxBarSize={22} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function PendenciasSite({ site, className }) {
  // null = o perfil não tem acesso àquele módulo: o item nem aparece
  const itens = [
    { valor: site.mensagensNaoLidas, rotulo: 'Mensagens não lidas', link: '/mensagens', icone: Mail },
    { valor: site.candidaturasNovas, rotulo: 'Candidaturas aguardando análise', link: '/candidaturas?status=enviada', icone: Briefcase },
    { valor: site.denunciasAbertas, rotulo: 'Denúncias em aberto', link: '/denuncias', icone: ShieldAlert },
  ].filter((i) => i.valor !== null)

  return (
    <section className={`card p-5 ${className}`}>
      <header className="mb-3">
        <h2 className="text-base font-semibold">Pendências do site</h2>
        <p className="text-xs text-stone-500">O que chegou pelo site e ainda espera alguém da equipe</p>
      </header>
      <ul className="divide-y divide-stone-100">
        {itens.map(({ valor, rotulo, link, icone: Icone }) => (
          <li key={link}>
            <Link to={link} className="group flex items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-3 text-sm text-stone-700">
                <Icone className="size-4 text-stone-400" aria-hidden />
                {rotulo}
              </span>
              <span className="flex items-center gap-2">
                <span className={`tabular font-display text-2xl font-bold ${valor ? 'text-stone-900' : 'text-stone-300'}`}>{numero(valor)}</span>
                <ArrowRight className="size-4 text-stone-300 transition group-hover:text-ocre-600" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PessoasPorSetor({ dados, className }) {
  return (
    <ChartCard
      className={className}
      titulo="Pessoas por setor"
      descricao="Funcionários cadastrados (exceto desligados)"
      acoes={
        <Link to="/funcionarios" className="flex items-center gap-1 text-xs font-medium text-ocre-600 hover:underline">
          <Briefcase className="size-3" /> Equipe
        </Link>
      }
    >
      <ResponsiveContainer width="100%" height={Math.max(200, dados.length * 30)}>
        <BarChart data={dados} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }} barCategoryGap={5}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="setor" width={110} {...eixo} tick={{ ...eixo.tick, fontSize: 11 }} />
          <Tooltip cursor={cursorBarra} content={<ChartTooltip formatarValor={(v) => `${v} pessoas`} />} />
          <Bar isAnimationActive={false} dataKey="total" name="Funcionários" fill="#57534e" radius={[0, 4, 4, 0]} maxBarSize={20}>
            <LabelList dataKey="total" position="right" className="fill-stone-600 text-[11px]" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
