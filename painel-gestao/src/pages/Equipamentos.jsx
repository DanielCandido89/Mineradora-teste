import { useDeferredValue, useMemo, useState } from 'react'
import clsx from 'clsx'
import { Plus, Wrench } from 'lucide-react'
import { STATUS_EQUIPAMENTO, TIPOS_EQUIPAMENTO } from '@serra-alta/shared'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Button } from '../components/ui/Button'
import { Busca, Select } from '../components/ui/Campos'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAcao, useExcluir, useLista, useSalvar, useUnidades } from '../hooks/useRecurso'
import { data as fmtData, numero } from '../lib/format'
import { situacaoManutencao, statusEquipamento } from '../lib/status'

const RECURSO = '/equipamentos'
const opcoesStatus = Object.entries(STATUS_EQUIPAMENTO).map(([valor, rotulo]) => ({ valor, rotulo }))

export default function Equipamentos() {
  const lista = useLista(RECURSO)
  const { data: unidades = [] } = useUnidades()
  const salvar = useSalvar(RECURSO, { mensagem: 'Equipamento salvo' })
  const excluir = useExcluir(RECURSO, { mensagem: 'Equipamento removido' })
  const registrarManutencao = useAcao(RECURSO, (id) => ({ caminho: `/${id}/manutencao`, method: 'POST' }), {
    mensagem: 'Manutenção registrada. Próxima revisão em 90 dias.',
  })

  const [filtros, setFiltros] = useState({ busca: '', status: '', unidade: '', situacao: '' })
  const busca = useDeferredValue(filtros.busca)
  const [editando, setEditando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const equipamentos = useMemo(() => lista.data ?? [], [lista.data])
  const opcoesUnidade = unidades.map((u) => ({ valor: u.id, rotulo: u.nome }))

  const contagem = useMemo(() => {
    const c = { operando: 0, manutencao: 0, parado: 0, atrasada: 0 }
    for (const e of equipamentos) {
      c[e.status]++
      if (e.situacao_manutencao === 'atrasada') c.atrasada++
    }
    return c
  }, [equipamentos])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return equipamentos.filter(
      (e) =>
        (!termo || `${e.codigo} ${e.nome} ${e.tipo} ${e.fabricante}`.toLowerCase().includes(termo)) &&
        (!filtros.status || e.status === filtros.status) &&
        (!filtros.unidade || String(e.unidade_id) === filtros.unidade) &&
        (!filtros.situacao || e.situacao_manutencao === filtros.situacao),
    )
  }, [equipamentos, busca, filtros.status, filtros.unidade, filtros.situacao])

  const campos = [
    { nome: 'codigo', rotulo: 'Código', obrigatorio: true, placeholder: 'ESC-05', ajuda: 'Formato: letras-números' },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true },
    { nome: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: TIPOS_EQUIPAMENTO, obrigatorio: true },
    { nome: 'fabricante', rotulo: 'Fabricante' },
    { nome: 'ano', rotulo: 'Ano de fabricação', tipo: 'number', passo: '1' },
    { nome: 'unidade_id', rotulo: 'Unidade', tipo: 'select', opcoes: opcoesUnidade, numerico: true, vazio: 'Sem alocação' },
    { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: opcoesStatus, obrigatorio: true, padrao: 'operando' },
    { nome: 'horimetro', rotulo: 'Horímetro (h)', tipo: 'number', passo: '1', min: 0, padrao: 0 },
    { nome: 'ultima_manutencao', rotulo: 'Última manutenção', tipo: 'date' },
    { nome: 'proxima_manutencao', rotulo: 'Próxima manutenção', tipo: 'date' },
  ]

  const colunas = [
    { chave: 'codigo', titulo: 'Código', render: (e) => <span className="font-mono text-xs font-semibold">{e.codigo}</span> },
    { chave: 'nome', titulo: 'Equipamento', render: (e) => (<><p className="font-medium text-stone-900">{e.nome}</p><p className="text-xs text-stone-500">{e.tipo}</p></>) },
    { chave: 'unidade_nome', titulo: 'Unidade', render: (e) => e.unidade_nome ?? '—' },
    { chave: 'fabricante', titulo: 'Fabricante', render: (e) => (<><p>{e.fabricante ?? '—'}</p><p className="text-xs text-stone-500">{e.ano ?? ''}</p></>) },
    { chave: 'horimetro', titulo: 'Horímetro', alinhar: 'right', render: (e) => `${numero(e.horimetro)} h` },
    {
      chave: 'proxima_manutencao',
      titulo: 'Próx. manutenção',
      render: (e) => (
        <div className="space-y-1">
          <p className="tabular">{fmtData(e.proxima_manutencao)}</p>
          <StatusBadge mapa={situacaoManutencao} valor={e.situacao_manutencao} />
        </div>
      ),
    },
    { chave: 'status', titulo: 'Status', render: (e) => <StatusBadge mapa={statusEquipamento} valor={e.status} /> },
    {
      render: (e) => (
        <AcoesLinha onEditar={() => setEditando(e)} onExcluir={() => setExcluindo(e)}>
          <button
            type="button"
            onClick={() => registrarManutencao.mutate(e.id)}
            className="rounded-md p-1.5 text-stone-400 hover:bg-emerald-50 hover:text-emerald-700"
            title="Registrar manutenção concluída hoje"
            aria-label={`Registrar manutenção de ${e.codigo}`}
          >
            <Wrench className="size-4" />
          </button>
        </AcoesLinha>
      ),
    },
  ]

  const filtroRapido = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: f[campo] === valor ? '' : valor }))

  return (
    <>
      <PageHeader titulo="Equipamentos" descricao="Frota e plano de manutenção preventiva">
        <Button icone={Plus} onClick={() => setEditando({})}>Novo equipamento</Button>
      </PageHeader>

      {/* Contadores que também funcionam como filtro rápido */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Contador rotulo="Operando" valor={contagem.operando} ativo={filtros.status === 'operando'} onClick={() => filtroRapido('status', 'operando')} cor="bg-emerald-500" />
        <Contador rotulo="Em manutenção" valor={contagem.manutencao} ativo={filtros.status === 'manutencao'} onClick={() => filtroRapido('status', 'manutencao')} cor="bg-amber-500" />
        <Contador rotulo="Parados" valor={contagem.parado} ativo={filtros.status === 'parado'} onClick={() => filtroRapido('status', 'parado')} cor="bg-red-500" />
        <Contador rotulo="Revisão atrasada" valor={contagem.atrasada} ativo={filtros.situacao === 'atrasada'} onClick={() => filtroRapido('situacao', 'atrasada')} cor="bg-red-700" />
      </div>

      <div className="card">
        <div className="grid gap-3 border-b border-stone-200 p-4 md:grid-cols-[2fr_1fr_1fr]">
          <Busca placeholder="Buscar por código, nome, tipo ou fabricante" value={filtros.busca} onChange={(e) => setFiltros((f) => ({ ...f, busca: e.target.value }))} aria-label="Buscar equipamento" />
          <Select opcoes={opcoesStatus} vazio="Todos os status" value={filtros.status} onChange={(e) => setFiltros((f) => ({ ...f, status: e.target.value }))} aria-label="Status" />
          <Select opcoes={opcoesUnidade} vazio="Todas as unidades" value={filtros.unidade} onChange={(e) => setFiltros((f) => ({ ...f, unidade: e.target.value }))} aria-label="Unidade" />
        </div>
        {lista.isLoading ? (
          <Carregando />
        ) : lista.error ? (
          <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
        ) : (
          <DataTable colunas={colunas} linhas={filtrados} linhaClassName={(e) => e.situacao_manutencao === 'atrasada' && 'bg-red-50/40'} />
        )}
      </div>

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={editando?.id ? `Editar ${editando.codigo}` : 'Novo equipamento'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) => salvar.mutateAsync({ id: editando?.id, dados })}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir equipamento?"
        mensagem={`${excluindo?.codigo} — ${excluindo?.nome} será removido da frota.`}
        carregando={excluir.isPending}
        onConfirmar={() => excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
      />
    </>
  )
}

function Contador({ rotulo, valor, cor, ativo, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={clsx('card flex items-center gap-3 px-4 py-3 text-left transition hover:border-stone-300', ativo && 'ring-2 ring-ocre-500')}
    >
      <span className={clsx('size-2.5 rounded-full', cor)} aria-hidden />
      <span className="flex-1 text-sm text-stone-600">{rotulo}</span>
      <span className="tabular font-display text-2xl font-bold text-stone-900">{valor}</span>
    </button>
  )
}
