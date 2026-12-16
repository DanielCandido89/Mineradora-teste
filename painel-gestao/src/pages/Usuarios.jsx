import { useMemo, useState } from 'react'
import { Send, UserPlus } from 'lucide-react'
import { DESCRICAO_PAPEIS, PAPEIS } from '@serra-alta/shared'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useAcao, useLista, useSalvar } from '../hooks/useRecurso'
import { data as fmtData, iniciais } from '../lib/format'

const RECURSO = '/usuarios'
const opcoesPapel = Object.entries(PAPEIS).map(([valor, rotulo]) => ({ valor, rotulo }))
// Ajuda do campo "Perfil": o que cada um vê
const ajudaPapeis = Object.entries(DESCRICAO_PAPEIS).map(([p, d]) => `${PAPEIS[p]}: ${d}`).join(' · ')

export default function Usuarios() {
  const { usuario: eu } = useAuth()
  const lista = useLista(RECURSO)
  const salvar = useSalvar(RECURSO, { mensagem: 'Usuário salvo' })
  const reenviar = useAcao(RECURSO, (id) => ({ caminho: `/${id}/convite`, method: 'POST' }), { mensagem: 'Convite reenviado' })
  const [editando, setEditando] = useState(null)

  const usuarios = useMemo(() => lista.data ?? [], [lista.data])
  const ativos = usuarios.filter((u) => u.ativo).length
  const novo = editando && !editando.id
  const souEu = editando?.id === eu.id

  // Novo: nome, e-mail e perfil (a pessoa cria a senha pelo convite).
  // Edição: o e-mail não muda (é o login da pessoa); dá para trocar o perfil e desativar.
  const campos = novo
    ? [
        { nome: 'nome', rotulo: 'Nome completo', obrigatorio: true, largo: true },
        { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, largo: true, ajuda: 'A pessoa recebe neste e-mail um convite para criar a própria senha.' },
        { nome: 'papel', rotulo: 'Perfil', tipo: 'select', opcoes: opcoesPapel, obrigatorio: true, largo: true, ajuda: ajudaPapeis },
      ]
    : [
        { nome: 'nome', rotulo: 'Nome completo', obrigatorio: true, largo: true },
        {
          nome: 'papel', rotulo: 'Perfil', tipo: 'select', obrigatorio: true, largo: true,
          // Você não pode tirar o seu próprio acesso de admin
          opcoes: souEu ? opcoesPapel.filter((o) => o.valor === 'admin') : opcoesPapel,
          ajuda: souEu ? 'Você não pode mudar o seu próprio perfil.' : ajudaPapeis,
        },
        ...(souEu ? [] : [{ nome: 'ativo', rotulo: 'Acesso ativo (desmarque para bloquear a entrada no painel)', tipo: 'checkbox' }]),
      ]

  const colunas = [
    {
      chave: 'nome',
      titulo: 'Usuário',
      render: (u) => (
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">{iniciais(u.nome)}</span>
          <div className="min-w-0">
            <p className="font-medium text-stone-900">
              {u.nome} {u.id === eu.id && <span className="text-xs font-normal text-stone-500">(você)</span>}
            </p>
            <p className="truncate text-xs text-stone-500">{u.email}</p>
          </div>
        </div>
      ),
    },
    { chave: 'papel', titulo: 'Perfil', render: (u) => <Badge tom={u.papel === 'admin' ? 'marca' : 'neutro'}>{PAPEIS[u.papel]}</Badge> },
    {
      chave: 'ativo',
      titulo: 'Situação',
      render: (u) => (u.ativo ? <Badge tom="bom">Ativo</Badge> : <Badge>Desativado</Badge>),
    },
    { chave: 'criado_em', titulo: 'Criado em', render: (u) => <span className="tabular">{fmtData(u.criado_em)}</span> },
    {
      render: (u) => (
        <AcoesLinha onEditar={() => setEditando({ ...u, ativo: Boolean(u.ativo) })}>
          {u.ativo && u.id !== eu.id ? (
            <button
              type="button"
              onClick={() => reenviar.mutate(u.id)}
              className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              title="Reenviar convite (link para criar a senha)"
              aria-label={`Reenviar convite para ${u.nome}`}
            >
              <Send className="size-4" />
            </button>
          ) : null}
        </AcoesLinha>
      ),
    },
  ]

  return (
    <>
      <PageHeader titulo="Usuários" descricao={`${ativos} com acesso ativo · quem sai da empresa é desativado, não apagado`}>
        <Button icone={UserPlus} onClick={() => setEditando({ papel: '' })}>Novo usuário</Button>
      </PageHeader>

      <div className="card">
        {lista.isLoading ? (
          <Carregando />
        ) : lista.error ? (
          <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
        ) : (
          <DataTable colunas={colunas} linhas={usuarios} linhaClassName={(u) => !u.ativo && 'opacity-60'} />
        )}
      </div>

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={novo ? 'Novo usuário' : `Editar ${editando?.nome ?? ''}`}
        descricao={novo ? 'Ao salvar, a pessoa recebe um e-mail para criar a senha (o link vale 48 horas).' : editando?.email}
        textoSalvar={novo ? 'Criar e enviar convite' : 'Salvar'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) =>
          salvar.mutateAsync({
            id: editando?.id,
            // Na edição de si mesmo não há o campo "ativo": continua ativo
            dados: novo ? dados : { ...dados, ativo: souEu ? true : dados.ativo },
          })
        }
      />
    </>
  )
}
