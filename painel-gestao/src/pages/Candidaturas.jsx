import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import clsx from 'clsx'
import { Download, FileText, GraduationCap, Link2, Mail, MapPin, Phone, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { ESCOLARIDADES, STATUS_CANDIDATURA } from '@serra-alta/shared'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Busca, Campo, Select } from '../components/ui/Campos'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAcao, useLista } from '../hooks/useRecurso'
import { baixarArquivo } from '../lib/api'
import { contemTermo, dataHora } from '../lib/format'
import { statusCandidatura } from '../lib/status'

const RECURSO = '/candidaturas'
const opcoesStatus = Object.entries(STATUS_CANDIDATURA).map(([valor, rotulo]) => ({ valor, rotulo }))

// A escolaridade do candidato atende à exigida pela vaga?
const atende = (pessoa, vaga) => !vaga || (pessoa && ESCOLARIDADES.indexOf(pessoa) >= ESCOLARIDADES.indexOf(vaga))

export default function Candidaturas() {
  const [params, setParams] = useSearchParams()
  const lista = useLista(RECURSO)
  const { data: vagas = [] } = useLista('/vagas')
  const [aberta, setAberta] = useState(null)
  const [termo, setTermo] = useState('')
  const busca = useDeferredValue(termo) // não trava a digitação
  const vaga = params.get('vaga') ?? ''
  const status = params.get('status') ?? ''

  const filtrar = (chave, valor) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (valor) n.set(chave, valor)
      else n.delete(chave)
      return n
    })

  const todas = useMemo(() => lista.data ?? [], [lista.data])
  const filtradas = todas.filter(
    (c) =>
      contemTermo(busca, c.nome, c.email) &&
      (!vaga || String(c.vaga_id) === vaga) &&
      (!status || c.status === status),
  )
  const contagem = Object.fromEntries(opcoesStatus.map(({ valor }) => [valor, todas.filter((c) => c.status === valor).length]))

  const colunas = [
    {
      chave: 'nome',
      titulo: 'Candidato',
      render: (c) => (
        <>
          <p className="font-medium text-stone-900">{c.nome}</p>
          <p className="text-xs text-stone-500">{c.cidade ? `${c.cidade}/${c.uf}` : c.email}</p>
        </>
      ),
    },
    { chave: 'vaga_titulo', titulo: 'Vaga' },
    {
      chave: 'escolaridade',
      titulo: 'Escolaridade',
      render: (c) =>
        c.escolaridade ? (
          <span className={clsx('flex items-center gap-1', !atende(c.escolaridade, c.vaga_escolaridade) && 'text-amber-700')}>
            {!atende(c.escolaridade, c.vaga_escolaridade) && <TriangleAlert className="size-3.5" aria-label="Abaixo do exigido" />}
            {c.escolaridade}
          </span>
        ) : (
          <span className="text-stone-400">Não informada</span>
        ),
    },
    { chave: 'criado_em', titulo: 'Recebida em', render: (c) => <span className="tabular">{dataHora(c.criado_em)}</span> },
    {
      chave: 'status',
      titulo: 'Status',
      ordenar: (c) => Object.keys(STATUS_CANDIDATURA).indexOf(c.status),
      render: (c) => <StatusBadge mapa={statusCandidatura} valor={c.status} />,
    },
  ]

  return (
    <>
      <PageHeader titulo="Candidaturas" descricao="Feitas pela área do candidato no site, com currículo em PDF.">
        <Busca
          placeholder="Buscar por nome ou e-mail"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          className="w-64"
          aria-label="Buscar candidato"
        />
        <Select
          opcoes={vagas.map((v) => ({ valor: String(v.id), rotulo: v.titulo }))}
          vazio="Todas as vagas"
          value={vaga}
          onChange={(e) => filtrar('vaga', e.target.value)}
          className="w-60"
          aria-label="Vaga"
        />
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {opcoesStatus.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            onClick={() => filtrar('status', status === valor ? '' : valor)}
            aria-pressed={status === valor}
            className={clsx('card flex items-center justify-between px-4 py-3 text-left transition hover:border-stone-300', status === valor && 'ring-2 ring-ocre-500')}
          >
            <StatusBadge mapa={statusCandidatura} valor={valor} />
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
          <DataTable colunas={colunas} linhas={filtradas} onLinhaClick={setAberta} linhaClassName={(c) => c.status === 'enviada' && 'font-medium'} />
        )}
      </div>

      <DetalheCandidatura candidatura={aberta} onFechar={() => setAberta(null)} />
    </>
  )
}

function DetalheCandidatura({ candidatura: c, onFechar }) {
  const [status, setStatus] = useState('')
  const [avisar, setAvisar] = useState(true)
  const atualizar = useAcao(RECURSO, ({ id, status, avisar }) => ({ caminho: `/${id}`, body: { status, avisar } }), { mensagem: 'Candidatura atualizada' })

  useEffect(() => {
    // Ao abrir uma candidatura nova, já sugere "Em análise"
    if (c) {
      setStatus(c.status === 'enviada' ? 'em_analise' : c.status)
      setAvisar(true)
    }
  }, [c])

  // O e-mail só sai se o status mudar (e "Enviada" não gera aviso)
  const vaiMudar = c && status !== c.status && status !== 'enviada'

  const baixar = () =>
    baixarArquivo(`${RECURSO}/${c.id}/curriculo`, c.curriculo_nome ?? 'curriculo.pdf').catch((e) => toast.error(e.message))

  return (
    <Modal
      aberto={Boolean(c)}
      onFechar={onFechar}
      titulo={c?.nome ?? ''}
      descricao={c ? `${c.vaga_titulo} · recebida em ${dataHora(c.criado_em)}` : ''}
      largura="max-w-2xl"
      rodape={
        <>
          <Button variante="secundario" onClick={onFechar}>Fechar</Button>
          <Button
            onClick={() => atualizar.mutate({ id: c.id, status, avisar }, { onSuccess: onFechar, onError: (e) => toast.error(e.message) })}
            carregando={atualizar.isPending}
          >
            Salvar status
          </Button>
        </>
      }
    >
      {c && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-2">
            <p className="flex items-center gap-2"><Mail className="size-4 text-stone-400" /><a href={`mailto:${c.email}`} className="text-ocre-600 hover:underline">{c.email}</a></p>
            <p className="flex items-center gap-2"><Phone className="size-4 text-stone-400" />{c.telefone ?? 'Não informado'}</p>
            <p className="flex items-center gap-2"><MapPin className="size-4 text-stone-400" />{c.cidade ? `${c.cidade}/${c.uf}` : 'Não informado'}</p>
            <p className="flex items-center gap-2">
              <GraduationCap className="size-4 text-stone-400" />
              {c.escolaridade ?? 'Não informada'}
              {c.vaga_escolaridade && (
                <Badge tom={atende(c.escolaridade, c.vaga_escolaridade) ? 'bom' : 'atencao'}>
                  vaga exige {c.vaga_escolaridade}
                </Badge>
              )}
            </p>
            {c.formacao && <p className="sm:col-span-2"><span className="label">Formação</span><br />{c.formacao}</p>}
            {c.linkedin && (
              <p className="flex items-center gap-2 sm:col-span-2">
                <Link2 className="size-4 text-stone-400" />
                <a href={c.linkedin} target="_blank" rel="noreferrer noopener" className="truncate text-ocre-600 hover:underline">{c.linkedin}</a>
              </p>
            )}
          </div>

          {c.resumo && (
            <div>
              <p className="label">Sobre o candidato</p>
              <p className="text-sm leading-relaxed whitespace-pre-line text-stone-700">{c.resumo}</p>
            </div>
          )}
          {c.mensagem && (
            <div>
              <p className="label">Mensagem para esta vaga</p>
              <p className="rounded-xl border border-stone-200 p-4 text-sm leading-relaxed whitespace-pre-line text-stone-800">{c.mensagem}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 p-4">
            <span className="flex min-w-0 items-center gap-3">
              <FileText className="size-8 shrink-0 text-red-600" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{c.curriculo_nome ?? 'Currículo removido pelo candidato'}</span>
                {c.curriculo_tamanho && <span className="text-xs text-stone-500">{Math.max(1, Math.round(c.curriculo_tamanho / 1024))} KB · PDF</span>}
              </span>
            </span>
            <Button variante="secundario" icone={Download} onClick={baixar} disabled={!c.curriculo_nome}>Baixar currículo</Button>
          </div>

          <Campo rotulo="Status da candidatura" htmlFor="status-candidatura" ajuda="O candidato acompanha este status na área dele no site.">
            <Select id="status-candidatura" opcoes={opcoesStatus} value={status} onChange={(e) => setStatus(e.target.value)} />
          </Campo>
          {vaiMudar && (
            <label className="flex items-start gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={avisar}
                onChange={(e) => setAvisar(e.target.checked)}
                className="mt-0.5 size-4 accent-ocre-500"
              />
              <span>
                Avisar o candidato por e-mail
                <span className="block text-xs text-stone-500">Ele recebe em {c.email} uma mensagem sobre o novo status.</span>
              </span>
            </label>
          )}
        </div>
      )}
    </Modal>
  )
}
