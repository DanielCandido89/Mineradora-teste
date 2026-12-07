import { useDeferredValue, useMemo, useState } from 'react'
import { Download, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { SETORES, STATUS_FUNCIONARIO, TURNOS } from '@serra-alta/shared'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Button } from '../components/ui/Button'
import { Busca, Select } from '../components/ui/Campos'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useExcluir, useLista, useSalvar, useUnidades } from '../hooks/useRecurso'
import { baixarArquivo } from '../lib/api'
import { brl, data as fmtData, hojeISO, iniciais } from '../lib/format'
import { statusFuncionario } from '../lib/status'

const RECURSO = '/funcionarios'
const opcoesStatus = Object.entries(STATUS_FUNCIONARIO).map(([valor, rotulo]) => ({ valor, rotulo }))

// Tempo de casa: '2019-03-11' -> '7 anos'
function tempoDeCasa(admissao) {
  const meses = Math.floor((Date.now() - new Date(admissao).getTime()) / (30.44 * 24 * 3600 * 1000))
  if (meses < 12) return `${Math.max(meses, 0)} ${meses === 1 ? 'mês' : 'meses'}`
  const anos = Math.floor(meses / 12)
  return `${anos} ${anos === 1 ? 'ano' : 'anos'}`
}

export default function Funcionarios() {
  const lista = useLista(RECURSO)
  const { data: unidades = [] } = useUnidades()
  const salvar = useSalvar(RECURSO, { mensagem: 'Funcionário salvo' })
  const excluir = useExcluir(RECURSO, { mensagem: 'Funcionário removido' })

  const [filtros, setFiltros] = useState({ busca: '', setor: '', unidade: '', status: '' })
  const busca = useDeferredValue(filtros.busca) // não trava a digitação em listas grandes
  const [editando, setEditando] = useState(null) // null = fechado, {} = novo, objeto = edição
  const [excluindo, setExcluindo] = useState(null)

  const opcoesUnidade = unidades.map((u) => ({ valor: u.id, rotulo: u.nome }))

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (lista.data ?? []).filter(
      (f) =>
        (!termo || `${f.nome} ${f.matricula} ${f.cargo}`.toLowerCase().includes(termo)) &&
        (!filtros.setor || f.setor === filtros.setor) &&
        (!filtros.unidade || String(f.unidade_id) === filtros.unidade) &&
        (!filtros.status || f.status === filtros.status),
    )
  }, [lista.data, busca, filtros.setor, filtros.unidade, filtros.status])

  const resumo = useMemo(() => {
    const emQuadro = filtrados.filter((f) => f.status !== 'desligado')
    return {
      total: emQuadro.length,
      ativos: filtrados.filter((f) => f.status === 'ativo').length,
      folha: emQuadro.reduce((s, f) => s + f.salario, 0),
    }
  }, [filtrados])

  const campos = [
    { nome: 'nome', rotulo: 'Nome completo', obrigatorio: true, largo: true },
    { nome: 'email', rotulo: 'E-mail corporativo', tipo: 'email', placeholder: 'nome@serraalta.com' },
    { nome: 'cargo', rotulo: 'Cargo', obrigatorio: true },
    { nome: 'setor', rotulo: 'Setor', tipo: 'select', opcoes: SETORES, obrigatorio: true },
    { nome: 'unidade_id', rotulo: 'Unidade', tipo: 'select', opcoes: opcoesUnidade, numerico: true, vazio: 'Sede / não alocado' },
    { nome: 'salario', rotulo: 'Salário (R$)', tipo: 'number', passo: '50', min: 0, obrigatorio: true },
    { nome: 'admissao', rotulo: 'Data de admissão', tipo: 'date', obrigatorio: true, padrao: hojeISO() },
    { nome: 'turno', rotulo: 'Turno', tipo: 'select', opcoes: TURNOS, obrigatorio: true },
    { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: opcoesStatus, obrigatorio: true, padrao: 'ativo' },
  ]

  const colunas = [
    { chave: 'matricula', titulo: 'Matrícula', render: (f) => <span className="font-mono text-xs text-stone-500">{f.matricula}</span> },
    {
      chave: 'nome',
      titulo: 'Nome',
      render: (f) => (
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">{iniciais(f.nome)}</span>
          <div className="min-w-0">
            <p className="font-medium text-stone-900">{f.nome}</p>
            <p className="truncate text-xs text-stone-500">{f.email ?? 'sem e-mail'}</p>
          </div>
        </div>
      ),
    },
    { chave: 'cargo', titulo: 'Cargo', render: (f) => (<><p>{f.cargo}</p><p className="text-xs text-stone-500">{f.setor}</p></>) },
    { chave: 'unidade_nome', titulo: 'Unidade', render: (f) => f.unidade_nome ?? <span className="text-stone-400">Sede</span> },
    { chave: 'turno', titulo: 'Turno' },
    { chave: 'salario', titulo: 'Salário', alinhar: 'right', render: (f) => brl(f.salario) },
    { chave: 'admissao', titulo: 'Admissão', render: (f) => (<><p className="tabular">{fmtData(f.admissao)}</p><p className="text-xs text-stone-500">{tempoDeCasa(f.admissao)}</p></>) },
    { chave: 'status', titulo: 'Situação', render: (f) => <StatusBadge mapa={statusFuncionario} valor={f.status} /> },
    { render: (f) => <AcoesLinha onEditar={() => setEditando(f)} onExcluir={() => setExcluindo(f)} /> },
  ]

  const alterarFiltro = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }))

  return (
    <>
      <PageHeader titulo="Funcionários" descricao="Cadastro de colaboradores das quatro unidades">
        <Button variante="secundario" icone={Download} onClick={() => baixarArquivo(`${RECURSO}/export.csv`, 'funcionarios.csv').catch((e) => toast.error(e.message))}>
          Exportar CSV
        </Button>
        <Button icone={UserPlus} onClick={() => setEditando({})}>Novo funcionário</Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Resumo rotulo="Em quadro (filtro atual)" valor={resumo.total} />
        <Resumo rotulo="Em atividade" valor={resumo.ativos} />
        <Resumo rotulo="Folha mensal (salários)" valor={brl(resumo.folha)} />
      </div>

      <div className="card">
        <div className="grid gap-3 border-b border-stone-200 p-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <Busca placeholder="Buscar por nome, matrícula ou cargo" value={filtros.busca} onChange={alterarFiltro('busca')} aria-label="Buscar funcionário" />
          <Select opcoes={SETORES} vazio="Todos os setores" value={filtros.setor} onChange={alterarFiltro('setor')} aria-label="Filtrar por setor" />
          <Select opcoes={opcoesUnidade} vazio="Todas as unidades" value={filtros.unidade} onChange={alterarFiltro('unidade')} aria-label="Filtrar por unidade" />
          <Select opcoes={opcoesStatus} vazio="Todas as situações" value={filtros.status} onChange={alterarFiltro('status')} aria-label="Filtrar por situação" />
        </div>
        {lista.isLoading ? <Carregando /> : lista.error ? <Erro erro={lista.error} onTentarNovamente={lista.refetch} /> : <DataTable colunas={colunas} linhas={filtrados} />}
      </div>

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={editando?.id ? `Editar ${editando.nome}` : 'Novo funcionário'}
        descricao={editando?.id ? `Matrícula ${editando.matricula}` : 'A matrícula é gerada automaticamente.'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) => salvar.mutateAsync({ id: editando?.id, dados })}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir funcionário?"
        mensagem={`O cadastro de ${excluindo?.nome} será apagado definitivamente. Para manter o histórico, prefira mudar a situação para "Desligado".`}
        carregando={excluir.isPending}
        onConfirmar={() => excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
      />
    </>
  )
}

function Resumo({ rotulo, valor }) {
  return (
    <div className="card px-4 py-3">
      <p className="text-xs text-stone-500">{rotulo}</p>
      <p className="tabular mt-0.5 font-display text-xl font-bold text-stone-900">{valor}</p>
    </div>
  )
}
