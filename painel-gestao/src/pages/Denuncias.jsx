import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { EyeOff, Lock, ShieldAlert, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { CATEGORIAS_DENUNCIA, STATUS_DENUNCIA } from '@serra-alta/shared'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Campo, Select } from '../components/ui/Campos'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAcao, useLista } from '../hooks/useRecurso'
import { data as fmtData, dataHora } from '../lib/format'
import { statusDenuncia } from '../lib/status'

const RECURSO = '/denuncias'
const opcoesStatus = Object.entries(STATUS_DENUNCIA).map(([valor, rotulo]) => ({ valor, rotulo }))

export default function Denuncias() {
  const lista = useLista(RECURSO)
  const [filtro, setFiltro] = useState({ status: '', categoria: '' })
  const [aberta, setAberta] = useState(null)

  const denuncias = useMemo(() => lista.data ?? [], [lista.data])
  const filtradas = denuncias.filter(
    (d) => (!filtro.status || d.status === filtro.status) && (!filtro.categoria || d.categoria === filtro.categoria),
  )
  const contagem = Object.fromEntries(Object.keys(STATUS_DENUNCIA).map((s) => [s, denuncias.filter((d) => d.status === s).length]))

  const colunas = [
    { chave: 'protocolo', titulo: 'Protocolo', render: (d) => <span className="font-mono text-xs font-semibold">{d.protocolo}</span> },
    { chave: 'criado_em', titulo: 'Recebida em', render: (d) => <span className="tabular">{dataHora(d.criado_em)}</span> },
    { chave: 'categoria', titulo: 'Categoria', render: (d) => (<><p className="font-medium text-stone-900">{d.categoria}</p><p className="text-xs text-stone-500">{d.unidade_nome ?? 'Local não informado'}</p></>) },
    {
      chave: 'anonimo',
      titulo: 'Denunciante',
      render: (d) => (d.anonimo ? <Badge icone={EyeOff}>Anônimo</Badge> : <Badge tom="info" icone={UserRound}>{d.conta_id ? 'Identificado · conta do site' : 'Identificado'}</Badge>),
    },
    { chave: 'status', titulo: 'Status', ordenar: (d) => Object.keys(STATUS_DENUNCIA).indexOf(d.status), render: (d) => <StatusBadge mapa={statusDenuncia} valor={d.status} /> },
  ]

  return (
    <>
      <PageHeader titulo="Canal de denúncias" descricao="Relatos enviados pelo site. Acesso restrito à administração (comitê de ética).">
        <Select opcoes={opcoesStatus} vazio="Todos os status" value={filtro.status} onChange={(e) => setFiltro((f) => ({ ...f, status: e.target.value }))} className="w-44" aria-label="Status" />
        <Select opcoes={CATEGORIAS_DENUNCIA} vazio="Todas as categorias" value={filtro.categoria} onChange={(e) => setFiltro((f) => ({ ...f, categoria: e.target.value }))} className="w-56" aria-label="Categoria" />
      </PageHeader>

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          Informação sigilosa. Não compartilhe o conteúdo fora do comitê e <strong>nunca tente identificar autores de denúncias anônimas</strong>.
          A resposta escrita aqui fica visível para o denunciante quando ele consulta o protocolo no site.
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {opcoesStatus.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            onClick={() => setFiltro((f) => ({ ...f, status: f.status === valor ? '' : valor }))}
            aria-pressed={filtro.status === valor}
            className={clsx('card flex items-center justify-between px-4 py-3 text-left transition hover:border-stone-300', filtro.status === valor && 'ring-2 ring-ocre-500')}
          >
            <StatusBadge mapa={statusDenuncia} valor={valor} />
            <span className="tabular font-display text-2xl font-bold text-stone-900">{contagem[valor]}</span>
            <span className="sr-only">{rotulo}</span>
          </button>
        ))}
      </div>

      <div className="card">
        {lista.isLoading ? (
          <Carregando />
        ) : lista.error ? (
          <Erro erro={lista.error} onTentarNovamente={lista.refetch} />
        ) : (
          <DataTable colunas={colunas} linhas={filtradas} onLinhaClick={setAberta} linhaClassName={(d) => d.status === 'recebida' && 'font-medium'} />
        )}
      </div>

      <DetalheDenuncia denuncia={aberta} onFechar={() => setAberta(null)} />
    </>
  )
}

function DetalheDenuncia({ denuncia, onFechar }) {
  const [status, setStatus] = useState('')
  const [resposta, setResposta] = useState('')
  const atualizar = useAcao(RECURSO, ({ id, ...body }) => ({ caminho: `/${id}`, body }), { mensagem: 'Denúncia atualizada' })

  useEffect(() => {
    if (!denuncia) return
    // Ao abrir uma denúncia nova, já sugere "Em análise"
    setStatus(denuncia.status === 'recebida' ? 'em_analise' : denuncia.status)
    setResposta(denuncia.resposta ?? '')
  }, [denuncia])

  const salvar = () =>
    atualizar.mutate(
      { id: denuncia.id, status, resposta: resposta.trim() || null },
      { onSuccess: onFechar, onError: (e) => toast.error(e.message) },
    )

  return (
    <Modal
      aberto={Boolean(denuncia)}
      onFechar={onFechar}
      titulo={`Denúncia ${denuncia?.protocolo ?? ''}`}
      descricao={denuncia ? `${denuncia.categoria} · recebida em ${dataHora(denuncia.criado_em)}` : ''}
      largura="max-w-2xl"
      rodape={
        <>
          <Button variante="secundario" onClick={onFechar}>Fechar</Button>
          <Button onClick={salvar} carregando={atualizar.isPending}>Salvar andamento</Button>
        </>
      }
    >
      {denuncia && (
        <div className="space-y-5">
          <dl className="grid gap-4 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-3">
            <div><dt className="label">Local</dt><dd>{denuncia.unidade_nome ?? 'Não informado'}</dd></div>
            <div><dt className="label">Quando ocorreu</dt><dd>{denuncia.data_ocorrido ? fmtData(denuncia.data_ocorrido) : 'Não informado'}</dd></div>
            <div>
              <dt className="label">Denunciante</dt>
              <dd>
                {denuncia.anonimo ? (
                  <span className="flex items-center gap-1 text-stone-600"><EyeOff className="size-4" /> Anônimo</span>
                ) : (
                  <>
                    <p>{denuncia.nome}</p>
                    <a href={`mailto:${denuncia.email}`} className="text-ocre-600 hover:underline">{denuncia.email}</a>
                    {denuncia.telefone && <p className="text-stone-500">{denuncia.telefone}</p>}
                  </>
                )}
              </dd>
            </div>
          </dl>

          <div>
            <p className="label flex items-center gap-1"><ShieldAlert className="size-3.5" /> Relato</p>
            <p className="rounded-xl border border-stone-200 p-4 text-[15px] leading-relaxed whitespace-pre-line text-stone-800">{denuncia.descricao}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <Campo rotulo="Status" htmlFor="status-denuncia">
              <Select id="status-denuncia" opcoes={opcoesStatus} value={status} onChange={(e) => setStatus(e.target.value)} />
            </Campo>
            <Campo rotulo="Resposta ao denunciante" htmlFor="resposta-denuncia" ajuda="Aparece no site para quem consultar este protocolo. Não inclua nomes de envolvidos.">
              <textarea id="resposta-denuncia" rows={4} className="input" value={resposta} onChange={(e) => setResposta(e.target.value)} />
            </Campo>
          </div>
          {denuncia.atualizado_em !== denuncia.criado_em && (
            <p className="text-xs text-stone-500">Última atualização: {dataHora(denuncia.atualizado_em)}</p>
          )}
        </div>
      )}
    </Modal>
  )
}
