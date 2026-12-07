import { useState } from 'react'
import clsx from 'clsx'
import { Link } from 'react-router'
import { Building2, ExternalLink, FileUser, GraduationCap, MapPin, Plus, Users } from 'lucide-react'
import { ESCOLARIDADES, SETORES, TIPOS_CONTRATO } from '@serra-alta/shared'
import { FormModal } from '../components/forms/FormModal'
import { AcoesLinha } from '../components/ui/AcoesLinha'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useAcao, useExcluir, useLista, useSalvar, useUnidades } from '../hooks/useRecurso'
import { data as fmtData } from '../lib/format'

const RECURSO = '/vagas'
const SITE_URL = import.meta.env.VITE_SITE_URL ?? 'http://localhost:5173'

export default function Vagas() {
  const lista = useLista(RECURSO)
  const { data: unidades = [] } = useUnidades()
  const salvar = useSalvar(RECURSO, { mensagem: 'Vaga salva' })
  const excluir = useExcluir(RECURSO, { mensagem: 'Vaga excluída' })
  const alternar = useAcao(RECURSO, ({ id, ativa }) => ({ caminho: `/${id}/ativa`, body: { ativa } }))

  const [editando, setEditando] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const campos = [
    { nome: 'titulo', rotulo: 'Título da vaga', obrigatorio: true, largo: true },
    { nome: 'setor', rotulo: 'Setor', tipo: 'select', opcoes: SETORES, obrigatorio: true },
    { nome: 'tipo_contrato', rotulo: 'Contrato', tipo: 'select', opcoes: TIPOS_CONTRATO, obrigatorio: true, padrao: 'CLT' },
    { nome: 'unidade_id', rotulo: 'Unidade', tipo: 'select', numerico: true, vazio: 'Várias / sede', opcoes: unidades.map((u) => ({ valor: u.id, rotulo: `${u.nome} — ${u.cidade}/${u.uf}` })), largo: true },
    { nome: 'escolaridade', rotulo: 'Escolaridade mínima', tipo: 'select', opcoes: ESCOLARIDADES, vazio: 'Não exigida' },
    { nome: 'quantidade', rotulo: 'Quantidade de vagas', tipo: 'number', min: 1, passo: 1, padrao: 1, obrigatorio: true },
    { nome: 'experiencia', rotulo: 'Experiência exigida', placeholder: 'Ex.: 2 anos com equipamentos pesados', largo: true },
    { nome: 'descricao', rotulo: 'Descrição', tipo: 'textarea', obrigatorio: true, largo: true },
    { nome: 'requisitos', rotulo: 'Requisitos', tipo: 'textarea', largo: true, ajuda: 'Um requisito por linha — no site vira uma lista.' },
    { nome: 'ativa', rotulo: 'Publicar no site', tipo: 'checkbox', padrao: true },
  ]

  const vagas = lista.data ?? []
  const abertas = vagas.filter((v) => v.ativa).length

  return (
    <>
      <PageHeader titulo="Vagas" descricao={`${abertas} vaga(s) publicadas no site · candidaturas com currículo chegam em Candidaturas`}>
        <a href={`${SITE_URL}/carreiras`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50">
          <ExternalLink className="size-4" /> Ver no site
        </a>
        <Button icone={Plus} onClick={() => setEditando({})}>Nova vaga</Button>
      </PageHeader>

      {lista.isLoading ? (
        <Carregando />
      ) : lista.error ? (
        <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
      ) : !vagas.length ? (
        <div className="card"><Vazio titulo="Nenhuma vaga cadastrada" acao={<Button icone={Plus} onClick={() => setEditando({})}>Criar a primeira</Button>} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {vagas.map((v) => (
            <article key={v.id} className={clsx('card flex flex-col p-5', !v.ativa && 'opacity-70')}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tom="marca">{v.tipo_contrato}</Badge>
                    <Badge>{v.setor}</Badge>
                    {v.escolaridade && <Badge tom="info" icone={GraduationCap}>{v.escolaridade}</Badge>}
                  </div>
                  <h2 className="mt-2 text-lg font-semibold">{v.titulo}</h2>
                </div>
                <AcoesLinha onEditar={() => setEditando({ ...v, ativa: Boolean(v.ativa) })} onExcluir={() => setExcluindo(v)} />
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-stone-600">{v.descricao}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
                <span className="flex items-center gap-1">
                  {v.unidade_nome ? <MapPin className="size-3.5" /> : <Building2 className="size-3.5" />}
                  {v.unidade_nome ? `${v.unidade_nome} · ${v.cidade}/${v.uf}` : 'Várias unidades'}
                </span>
                <span className="flex items-center gap-1"><Users className="size-3.5" /> {v.quantidade} posição(ões)</span>
                <Link to={`/candidaturas?vaga=${v.id}`} className="flex items-center gap-1 font-medium text-ocre-600 hover:underline">
                  <FileUser className="size-3.5" /> {v.candidaturas} candidatura(s)
                </Link>
                <span>Criada em {fmtData(v.criada_em)}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <span className={clsx('text-sm font-medium', v.ativa ? 'text-emerald-700' : 'text-stone-500')}>
                  {v.ativa ? 'Publicada no site' : 'Fechada'}
                </span>
                <Interruptor ativo={Boolean(v.ativa)} rotulo={`Publicar ${v.titulo}`} onAlternar={() => alternar.mutate({ id: v.id, ativa: !v.ativa })} />
              </div>
            </article>
          ))}
        </div>
      )}

      <FormModal
        aberto={editando !== null}
        onFechar={() => setEditando(null)}
        titulo={editando?.id ? 'Editar vaga' : 'Nova vaga'}
        campos={campos}
        inicial={editando}
        onSalvar={(dados) => salvar.mutateAsync({ id: editando?.id, dados })}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir vaga?"
        mensagem={`"${excluindo?.titulo}" sairá do site. As mensagens de candidatos continuam em Mensagens.`}
        carregando={excluir.isPending}
        onConfirmar={() => excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
      />
    </>
  )
}

function Interruptor({ ativo, rotulo, onAlternar }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      aria-label={rotulo}
      onClick={onAlternar}
      className={clsx('relative h-6 w-11 rounded-full transition', ativo ? 'bg-emerald-600' : 'bg-stone-300')}
    >
      <span className={clsx('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', ativo && 'translate-x-5')} />
    </button>
  )
}
