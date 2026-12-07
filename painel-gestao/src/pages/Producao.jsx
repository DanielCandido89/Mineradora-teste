import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Plus } from 'lucide-react'
import { MINERIOS } from '@serra-alta/shared'
import { ChartCard, Legenda } from '../components/charts/ChartCard'
import { ChartTooltip } from '../components/charts/ChartTooltip'
import { corDaUnidade, cursorLinha, eixo, grade } from '../components/charts/tema'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Campos'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useExcluir, useLista, useSalvar, useUnidades } from '../hooks/useRecurso'
import { querystring } from '../lib/api'
import { compacto, data as fmtData, hojeISO, numero, toISODate } from '../lib/format'

const RECURSO = '/producao'
const JANELAS = [
  { valor: '7', rotulo: 'Últimos 7 dias' },
  { valor: '30', rotulo: 'Últimos 30 dias' },
  { valor: '90', rotulo: 'Últimos 90 dias' },
]

const diaCurto = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

export default function Producao() {
  const { data: unidades = [] } = useUnidades()
  const [janela, setJanela] = useState('30')
  const [unidadeFiltro, setUnidadeFiltro] = useState('')

  const inicio = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - Number(janela) + 1)
    return toISODate(d)
  }, [janela])

  const lista = useLista(RECURSO, querystring({ inicio, fim: hojeISO(), unidade_id: unidadeFiltro }))
  const salvar = useSalvar(RECURSO, { mensagem: 'Produção registrada' })
  const excluir = useExcluir(RECURSO, { mensagem: 'Registro excluído' })
  const [editando, setEditando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const registros = lista.data ?? []
  const unidadesVisiveis = unidadeFiltro ? unidades.filter((u) => String(u.id) === unidadeFiltro) : unidades

  // Linha por dia, coluna por unidade: { data, u1, u2, ... }
  const serieDiaria = useMemo(() => {
    const porDia = {}
    for (const r of registros) {
      porDia[r.data] ??= { data: r.data }
      porDia[r.data][`u${r.unidade_id}`] = (porDia[r.data][`u${r.unidade_id}`] ?? 0) + r.toneladas
    }
    return Object.values(porDia).sort((a, b) => a.data.localeCompare(b.data))
  }, [registros])

  // Totais por unidade no período
  const resumo = useMemo(
    () =>
      unidadesVisiveis.map((u) => {
        const doUnidade = registros.filter((r) => r.unidade_id === u.id)
        const total = doUnidade.reduce((s, r) => s + r.toneladas, 0)
        const comTeor = doUnidade.filter((r) => r.teor !== null)
        return {
          ...u,
          total,
          media: doUnidade.length ? total / doUnidade.length : 0,
          teor: comTeor.length ? comTeor.reduce((s, r) => s + r.teor, 0) / comTeor.length : null,
        }
      }),
    [registros, unidadesVisiveis],
  )

  const campos = [
    { nome: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true, padrao: hojeISO() },
    { nome: 'unidade_id', rotulo: 'Unidade', tipo: 'select', numerico: true, obrigatorio: true, opcoes: unidades.map((u) => ({ valor: u.id, rotulo: u.nome })) },
    { nome: 'toneladas', rotulo: 'Toneladas extraídas', tipo: 'number', passo: '1', min: 0, obrigatorio: true },
    { nome: 'teor', rotulo: 'Teor médio', tipo: 'number', passo: '0.01', min: 0, ajuda: '% para ferro e cobre · g/t para ouro' },
    { nome: 'observacao', rotulo: 'Observação', tipo: 'textarea', largo: true, linhas: 2, placeholder: 'Ex.: parada de 4h na britagem por manutenção' },
  ]

  const colunas = [
    { chave: 'data', titulo: 'Data', render: (r) => <span className="tabular">{fmtData(r.data)}</span> },
    {
      chave: 'unidade_nome',
      titulo: 'Unidade',
      render: (r) => (
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: corDaUnidade(r.unidade_id) }} aria-hidden />
          {r.unidade_nome}
        </span>
      ),
    },
    { chave: 'minerio', titulo: 'Minério', render: (r) => MINERIOS[r.minerio].nome },
    { chave: 'toneladas', titulo: 'Toneladas', alinhar: 'right', render: (r) => numero(r.toneladas) },
    { chave: 'teor', titulo: 'Teor', alinhar: 'right', render: (r) => (r.teor === null ? '—' : `${numero(r.teor)} ${MINERIOS[r.minerio].unidadeTeor}`) },
    { chave: 'observacao', titulo: 'Observação', render: (r) => <span className="text-stone-500">{r.observacao || '—'}</span> },
    { render: (r) => <AcoesLinha onEditar={() => setEditando(r)} onExcluir={() => setExcluindo(r)} /> },
  ]

  return (
    <>
      <PageHeader titulo="Produção" descricao="Registro diário de minério extraído por unidade">
        <Select opcoes={JANELAS} value={janela} onChange={(e) => setJanela(e.target.value)} className="w-44" aria-label="Período" />
        <Select opcoes={unidades.map((u) => ({ valor: u.id, rotulo: u.nome }))} vazio="Todas as unidades" value={unidadeFiltro} onChange={(e) => setUnidadeFiltro(e.target.value)} className="w-52" aria-label="Unidade" />
        <Button icone={Plus} onClick={() => setEditando({})}>Registrar produção</Button>
      </PageHeader>

      {lista.isLoading ? (
        <Carregando />
      ) : lista.error ? (
        <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {resumo.map((u) => (
              <div key={u.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-medium text-stone-700">
                    <span className="size-2.5 rounded-sm" style={{ background: corDaUnidade(u.id) }} aria-hidden />
                    {u.nome}
                  </p>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-stone-600">{MINERIOS[u.minerio].simbolo}</span>
                </div>
                <p className="tabular mt-2 font-display text-2xl font-bold text-stone-900">{compacto(u.total)} t</p>
                <p className="tabular mt-1 text-xs text-stone-500">
                  média {numero(Math.round(u.media))} t/dia
                  {u.teor !== null && ` · teor ${u.teor.toFixed(2).replace('.', ',')} ${MINERIOS[u.minerio].unidadeTeor}`}
                </p>
              </div>
            ))}
          </div>

          <ChartCard
            className="mb-4"
            titulo="Produção diária"
            descricao="Toneladas por dia em cada unidade"
            legenda={<Legenda itens={unidadesVisiveis.map((u) => ({ nome: u.nome, cor: corDaUnidade(u.id) }))} />}
            tabela={{
              colunas: [
                { titulo: 'Dia', valor: (l) => fmtData(l.data) },
                ...unidadesVisiveis.map((u) => ({ titulo: u.nome, valor: (l) => numero(l[`u${u.id}`] ?? 0), alinhar: 'right' })),
              ],
              linhas: [...serieDiaria].reverse(),
            }}
          >
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={serieDiaria} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid {...grade} />
                <XAxis dataKey="data" tickFormatter={diaCurto} minTickGap={24} {...eixo} />
                <YAxis tickFormatter={(v) => `${compacto(v)} t`} width={78} {...eixo} />
                <Tooltip cursor={cursorLinha} content={<ChartTooltip formatarValor={(v) => `${numero(v)} t`} formatarRotulo={fmtData} total />} />
                {unidadesVisiveis.map((u) => (
                  <Line
                    key={u.id}
                    type="monotone"
                    isAnimationActive={false}
                    dataKey={`u${u.id}`}
                    name={u.nome}
                    stroke={corDaUnidade(u.id)}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <div className="card">
            <DataTable colunas={colunas} linhas={registros} porPagina={20} />
          </div>
        </>
      )}

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={editando?.id ? 'Editar registro de produção' : 'Registrar produção'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) => salvar.mutateAsync({ id: editando?.id, dados })}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir registro?"
        mensagem={`Produção de ${excluindo ? fmtData(excluindo.data) : ''} em ${excluindo?.unidade_nome} será removida.`}
        carregando={excluir.isPending}
        onConfirmar={() => excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
      />
    </>
  )
}
