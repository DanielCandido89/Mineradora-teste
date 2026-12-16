import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { Briefcase, Mail, MailOpen, Reply, Trash2 } from 'lucide-react'
import { ASSUNTOS_CONTATO } from '@serra-alta/shared'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Busca, Select } from '../components/ui/Campos'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useAcao, useExcluir, useLista } from '../hooks/useRecurso'
import { contemTermo, dataHora, iniciais } from '../lib/format'

const RECURSO = '/contatos'

export default function Mensagens() {
  const lista = useLista(RECURSO)
  const marcar = useAcao(RECURSO, ({ id, lido }) => ({ caminho: `/${id}/lido`, body: { lido } }))
  const excluir = useExcluir(RECURSO, { mensagem: 'Mensagem excluída' })

  const [filtro, setFiltro] = useState({ situacao: '', assunto: '', busca: '' })
  const busca = useDeferredValue(filtro.busca) // não trava a digitação
  const [selecionadaId, setSelecionadaId] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const mensagens = useMemo(
    () =>
      (lista.data ?? []).filter(
        (m) =>
          contemTermo(busca, m.nome, m.email) &&
          (!filtro.assunto || m.assunto === filtro.assunto) &&
          (!filtro.situacao || (filtro.situacao === 'nao_lidas' ? !m.lido : m.lido)),
      ),
    [lista.data, filtro.assunto, filtro.situacao, busca],
  )
  const selecionada = (lista.data ?? []).find((m) => m.id === selecionadaId)
  const naoLidas = (lista.data ?? []).filter((m) => !m.lido).length

  // Abrir uma mensagem a marca como lida
  const { mutate: marcarComoLida } = marcar
  useEffect(() => {
    if (selecionada && !selecionada.lido) marcarComoLida({ id: selecionada.id, lido: true })
  }, [selecionada, marcarComoLida])

  if (lista.isLoading) return <Carregando />
  if (lista.error) return <Erro erro={lista.error} onTentarNovamente={lista.refetch} />

  return (
    <>
      <PageHeader titulo="Mensagens do site" descricao={`${naoLidas} não lida(s) · enviadas pelo formulário de contato do site institucional`}>
        <Busca
          placeholder="Buscar por nome ou e-mail"
          value={filtro.busca}
          onChange={(e) => setFiltro((f) => ({ ...f, busca: e.target.value }))}
          className="w-64"
          aria-label="Buscar mensagem"
        />
        <Select
          opcoes={[{ valor: 'nao_lidas', rotulo: 'Não lidas' }, { valor: 'lidas', rotulo: 'Lidas' }]}
          vazio="Todas"
          value={filtro.situacao}
          onChange={(e) => setFiltro((f) => ({ ...f, situacao: e.target.value }))}
          className="w-36"
          aria-label="Situação"
        />
        <Select opcoes={ASSUNTOS_CONTATO} vazio="Todos os assuntos" value={filtro.assunto} onChange={(e) => setFiltro((f) => ({ ...f, assunto: e.target.value }))} className="w-48" aria-label="Assunto" />
      </PageHeader>

      <div className="card grid min-h-[560px] overflow-hidden lg:grid-cols-[380px_1fr]">
        {/* Caixa de entrada */}
        <ul className="max-h-[70vh] divide-y divide-stone-100 overflow-y-auto border-b border-stone-200 lg:max-h-none lg:border-r lg:border-b-0">
          {!mensagens.length && <Vazio titulo="Nenhuma mensagem" texto="Nada corresponde aos filtros." />}
          {mensagens.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setSelecionadaId(m.id)}
                className={clsx(
                  'flex w-full gap-3 px-4 py-3 text-left transition',
                  selecionadaId === m.id ? 'bg-ocre-50' : 'hover:bg-stone-50',
                )}
              >
                <span className="relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                  {iniciais(m.nome)}
                  {!m.lido && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-ocre-500 ring-2 ring-white" aria-label="Não lida" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={clsx('truncate text-sm', m.lido ? 'text-stone-700' : 'font-semibold text-stone-900')}>{m.nome}</span>
                    <span className="tabular shrink-0 text-xs text-stone-400">{dataHora(m.criado_em)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-stone-500">{m.assunto}{m.vaga_titulo && ` · ${m.vaga_titulo}`}</span>
                  <span className="mt-0.5 block truncate text-xs text-stone-500">{m.mensagem}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        {/* Leitura */}
        <div className="p-6">
          {!selecionada ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-stone-400">
              <Mail className="size-10" aria-hidden />
              <p className="mt-2 text-sm">Selecione uma mensagem para ler</p>
            </div>
          ) : (
            <article>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tom="marca">{selecionada.assunto}</Badge>
                    {selecionada.vaga_titulo && <Badge icone={Briefcase}>{selecionada.vaga_titulo}</Badge>}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold">{selecionada.nome}</h2>
                  <p className="text-sm text-stone-500">
                    {selecionada.email}
                    {selecionada.telefone && ` · ${selecionada.telefone}`} · {dataHora(selecionada.criado_em)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`mailto:${selecionada.email}?subject=${encodeURIComponent(`Re: ${selecionada.assunto} — Serra Alta Mineração`)}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ocre-500 px-2.5 text-xs font-medium text-white hover:bg-ocre-600"
                  >
                    <Reply className="size-4" /> Responder
                  </a>
                  <Button variante="secundario" tamanho="sm" icone={MailOpen} onClick={() => { marcar.mutate({ id: selecionada.id, lido: false }); setSelecionadaId(null) }}>
                    Marcar como não lida
                  </Button>
                  <Button variante="secundario" tamanho="icone" onClick={() => setExcluindo(selecionada)} aria-label="Excluir mensagem" title="Excluir">
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                </div>
              </div>
              <p className="mt-5 text-[15px] leading-relaxed whitespace-pre-line text-stone-700">{selecionada.mensagem}</p>
            </article>
          )}
        </div>
      </div>

      <ConfirmDialog
        aberto={excluindo !== null}
        onFechar={() => setExcluindo(null)}
        titulo="Excluir mensagem?"
        mensagem={`A mensagem de ${excluindo?.nome} será apagada.`}
        carregando={excluir.isPending}
        onConfirmar={() =>
          excluir.mutate(excluindo.id, {
            onSuccess: () => {
              setExcluindo(null)
              setSelecionadaId(null)
            },
          })
        }
      />
    </>
  )
}
