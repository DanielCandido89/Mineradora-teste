import { useDeferredValue, useMemo, useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, Download, Plus, Scale } from 'lucide-react'
import { toast } from 'sonner'
import clsx from 'clsx'
import { CATEGORIAS } from '@serra-alta/shared'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Busca, Campo, Select } from '../components/ui/Campos'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useExcluir, useLista, useSalvar, useUnidades } from '../hooks/useRecurso'
import { baixarArquivo, querystring } from '../lib/api'
import { brl, data as fmtData, hojeISO, intervaloMes, toISODate } from '../lib/format'

const RECURSO = '/lancamentos'

// Atalhos de período
const PERIODOS = {
  mes: { rotulo: 'Este mês', intervalo: () => intervaloMes(0) },
  anterior: { rotulo: 'Mês anterior', intervalo: () => intervaloMes(-1) },
  trimestre: { rotulo: 'Últimos 3 meses', intervalo: () => ({ inicio: intervaloMes(-2).inicio, fim: intervaloMes(0).fim }) },
  ano: { rotulo: 'Este ano', intervalo: () => ({ inicio: `${new Date().getFullYear()}-01-01`, fim: hojeISO() }) },
  doze: {
    rotulo: 'Últimos 12 meses',
    intervalo: () => {
      const h = new Date()
      return { inicio: toISODate(new Date(h.getFullYear(), h.getMonth() - 11, 1)), fim: hojeISO() }
    },
  },
  personalizado: { rotulo: 'Personalizado' },
}

const todasCategorias = [...CATEGORIAS.receita, ...CATEGORIAS.despesa]

export default function Financeiro() {
  const { data: unidades = [] } = useUnidades()
  const [periodo, setPeriodo] = useState('anterior')
  const [datas, setDatas] = useState(intervaloMes(-1))
  const [filtros, setFiltros] = useState({ tipo: '', categoria: '', unidade_id: '', busca: '' })
  const busca = useDeferredValue(filtros.busca)

  // Os filtros viram parâmetros da URL da API: o banco faz a filtragem
  const params = querystring({ ...datas, ...filtros, busca })
  const lista = useLista(RECURSO, params)
  const salvar = useSalvar(RECURSO, { mensagem: 'Lançamento salvo' })
  const excluir = useExcluir(RECURSO, { mensagem: 'Lançamento excluído' })

  const [editando, setEditando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const opcoesUnidade = unidades.map((u) => ({ valor: u.id, rotulo: u.nome }))
  const categoriasDoFiltro = filtros.tipo ? CATEGORIAS[filtros.tipo] : todasCategorias

  const escolherPeriodo = (p) => {
    setPeriodo(p)
    if (PERIODOS[p].intervalo) setDatas(PERIODOS[p].intervalo())
  }

  const alterarFiltro = (campo) => (e) =>
    setFiltros((f) => ({ ...f, [campo]: e.target.value, ...(campo === 'tipo' && { categoria: '' }) }))

  const campos = useMemo(
    () => [
      { nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, padrao: 'despesa', opcoes: [{ valor: 'receita', rotulo: 'Receita' }, { valor: 'despesa', rotulo: 'Despesa' }] },
      { nome: 'categoria', rotulo: 'Categoria', tipo: 'select', obrigatorio: true, dependeDe: 'tipo', opcoes: (v) => CATEGORIAS[v.tipo] ?? [] },
      { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, largo: true, placeholder: 'Ex.: Diesel da frota — Mina Serra Alta' },
      { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'number', passo: '0.01', min: 0, obrigatorio: true },
      { nome: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true, padrao: hojeISO() },
      { nome: 'unidade_id', rotulo: 'Unidade', tipo: 'select', opcoes: opcoesUnidade, numerico: true, vazio: 'Corporativo (sem unidade)', largo: true },
    ],
    [opcoesUnidade],
  )

  const colunas = [
    { chave: 'data', titulo: 'Data', render: (l) => <span className="tabular">{fmtData(l.data)}</span> },
    {
      chave: 'descricao',
      titulo: 'Descrição',
      render: (l) => (
        <>
          <p className="font-medium text-stone-900">{l.descricao}</p>
          <p className="text-xs text-stone-500">{l.unidade_nome ?? 'Corporativo'}</p>
        </>
      ),
    },
    {
      chave: 'categoria',
      titulo: 'Categoria',
      render: (l) => (
        <Badge tom={l.tipo === 'receita' ? 'bom' : 'neutro'} icone={l.tipo === 'receita' ? ArrowUpCircle : ArrowDownCircle}>
          {l.categoria}
        </Badge>
      ),
    },
    {
      chave: 'valor',
      titulo: 'Valor',
      alinhar: 'right',
      ordenar: (l) => (l.tipo === 'despesa' ? -l.valor : l.valor),
      render: (l) => (
        <span className={clsx('font-semibold', l.tipo === 'receita' ? 'text-emerald-700' : 'text-stone-800')}>
          {l.tipo === 'receita' ? '+' : '−'} {brl(l.valor)}
        </span>
      ),
    },
    { render: (l) => <AcoesLinha onEditar={() => setEditando(l)} onExcluir={() => setExcluindo(l)} /> },
  ]

  const totais = lista.data?.totais

  return (
    <>
      <PageHeader titulo="Financeiro" descricao="Receitas e despesas de todas as unidades">
        <Button
          variante="secundario"
          icone={Download}
          onClick={() => baixarArquivo(`${RECURSO}/export.csv${params}`, `lancamentos_${datas.inicio}_${datas.fim}.csv`).catch((e) => toast.error(e.message))}
        >
          Exportar CSV
        </Button>
        <Button icone={Plus} onClick={() => setEditando({})}>Novo lançamento</Button>
      </PageHeader>

      {/* Período */}
      <div className="card mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap gap-1 rounded-lg bg-stone-100 p-1" role="group" aria-label="Período">
            {Object.entries(PERIODOS).map(([chave, p]) => (
              <button
                key={chave}
                type="button"
                onClick={() => escolherPeriodo(chave)}
                aria-pressed={periodo === chave}
                className={clsx(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition',
                  periodo === chave ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800',
                )}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
          <Campo rotulo="De" htmlFor="inicio">
            <input id="inicio" type="date" className="input w-40" value={datas.inicio} onChange={(e) => { setPeriodo('personalizado'); setDatas((d) => ({ ...d, inicio: e.target.value })) }} />
          </Campo>
          <Campo rotulo="Até" htmlFor="fim">
            <input id="fim" type="date" className="input w-40" value={datas.fim} onChange={(e) => { setPeriodo('personalizado'); setDatas((d) => ({ ...d, fim: e.target.value })) }} />
          </Campo>
        </div>
      </div>

      {/* Totais do filtro */}
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Total rotulo="Receitas" valor={totais?.receitas} icone={ArrowUpCircle} cor="text-emerald-600" />
        <Total rotulo="Despesas" valor={totais?.despesas} icone={ArrowDownCircle} cor="text-stone-500" />
        <Total rotulo="Resultado" valor={totais?.saldo} icone={Scale} cor={totais?.saldo < 0 ? 'text-red-600' : 'text-ocre-600'} destaque />
      </div>

      <div className="card">
        <div className="grid gap-3 border-b border-stone-200 p-4 md:grid-cols-[2fr_1fr_1.4fr_1.4fr]">
          <Busca placeholder="Buscar na descrição" value={filtros.busca} onChange={alterarFiltro('busca')} aria-label="Buscar lançamento" />
          <Select opcoes={[{ valor: 'receita', rotulo: 'Receitas' }, { valor: 'despesa', rotulo: 'Despesas' }]} vazio="Todos os tipos" value={filtros.tipo} onChange={alterarFiltro('tipo')} aria-label="Tipo" />
          <Select opcoes={categoriasDoFiltro} vazio="Todas as categorias" value={filtros.categoria} onChange={alterarFiltro('categoria')} aria-label="Categoria" />
          <Select opcoes={opcoesUnidade} vazio="Todas as unidades" value={filtros.unidade_id} onChange={alterarFiltro('unidade_id')} aria-label="Unidade" />
        </div>
        {lista.isLoading ? (
          <Carregando />
        ) : lista.error ? (
          <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
        ) : (
          <DataTable colunas={colunas} linhas={lista.data.itens} porPagina={20} />
        )}
      </div>

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={editando?.id ? 'Editar lançamento' : 'Novo lançamento'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) => salvar.mutateAsync({ id: editando?.id, dados })}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir lançamento?"
        mensagem={`"${excluindo?.descricao}" (${brl(excluindo?.valor)}) será removido.`}
        carregando={excluir.isPending}
        onConfirmar={() => excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
      />
    </>
  )
}

function Total({ rotulo, valor, icone: Icone, cor, destaque }) {
  return (
    <div className={clsx('card flex items-center gap-3 px-4 py-3', destaque && 'ring-1 ring-ocre-100')}>
      <Icone className={clsx('size-8', cor)} aria-hidden />
      <div>
        <p className="text-xs text-stone-500">{rotulo}</p>
        <p className="tabular font-display text-xl font-bold text-stone-900">{valor === undefined ? '—' : brl(valor)}</p>
      </div>
    </div>
  )
}
