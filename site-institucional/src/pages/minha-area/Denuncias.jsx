import { useState } from 'react'
import { Link } from 'react-router'
import clsx from 'clsx'
import { Archive, ChevronDown, CircleCheck, CircleDot, EyeOff, Plus, Search, ShieldAlert } from 'lucide-react'
import { STATUS_DENUNCIA } from '@serra-alta/shared'
import { useDadosConta } from '../../hooks/useDadosConta'
import { dataBR } from '../../lib/candidatura'

const ESTILO = {
  recebida: { icone: CircleDot, classe: 'bg-sky-50 text-sky-800 ring-sky-200' },
  em_analise: { icone: Search, classe: 'bg-amber-50 text-amber-800 ring-amber-200' },
  concluida: { icone: CircleCheck, classe: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  arquivada: { icone: Archive, classe: 'bg-stone-100 text-stone-600 ring-stone-200' },
}

export default function Denuncias() {
  const { dados: denuncias = [], carregando, erro } = useDadosConta('/conta/me/denuncias')

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <aside className="space-y-4">
        <h2 className="text-2xl font-extrabold">Minhas denúncias</h2>
        <p className="text-sm leading-relaxed text-stone-600">
          Aqui ficam as denúncias que você enviou <strong>identificado</strong> enquanto estava conectado, com o andamento e a resposta do comitê de ética.
        </p>
        <p className="flex gap-3 rounded-2xl bg-areia-100 p-4 text-sm leading-relaxed text-stone-600">
          <EyeOff className="mt-0.5 size-4 shrink-0 text-ocre-600" aria-hidden />
          <span>
            Denúncias <strong>anônimas</strong> nunca são ligadas à sua conta, nem quando você está logado. Para acompanhá-las, use o
            protocolo em <Link to="/canal-de-denuncias?aba=acompanhar" className="font-semibold text-ocre-600 underline">Acompanhar protocolo</Link>.
          </span>
        </p>
        <Link to="/canal-de-denuncias" className="btn btn-primario">
          <Plus className="size-4" aria-hidden /> Nova denúncia
        </Link>
      </aside>

      <section aria-label="Histórico">
        {carregando ? (
          <p className="text-stone-500">Carregando...</p>
        ) : erro ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{erro.message}</p>
        ) : !denuncias.length ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-areia-200 bg-white px-6 py-14 text-center">
            <ShieldAlert className="size-10 text-stone-300" aria-hidden />
            <p className="mt-4 font-semibold text-pedra-900">Nenhuma denúncia identificada ainda</p>
            <p className="mt-1 max-w-sm text-sm text-stone-500">Quando você enviar uma denúncia identificada estando conectado, ela aparece aqui.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {denuncias.map((d) => <ItemDenuncia key={d.protocolo} denuncia={d} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

function ItemDenuncia({ denuncia: d }) {
  const [aberta, setAberta] = useState(false)
  const { icone: Icone, classe } = ESTILO[d.status] ?? ESTILO.recebida

  return (
    <li className={clsx('rounded-2xl border bg-white transition', aberta ? 'border-ocre-300' : 'border-areia-200')}>
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex w-full flex-wrap items-center gap-x-5 gap-y-2 p-5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-sm font-bold text-pedra-900">{d.protocolo}</span>
          <span className="mt-0.5 block text-sm text-stone-500">{d.categoria} · enviada em {dataBR(d.criado_em)}</span>
        </span>
        <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', classe)}>
          <Icone className="size-3.5" aria-hidden /> {STATUS_DENUNCIA[d.status]}
        </span>
        <ChevronDown className={clsx('size-5 text-stone-400 transition', aberta && 'rotate-180')} aria-hidden />
      </button>
      {aberta && (
        <div className="space-y-4 border-t border-areia-200 p-5">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Local</dt><dd>{d.unidade_nome ?? 'Não informado'}</dd></div>
            <div><dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Quando ocorreu</dt><dd>{d.data_ocorrido ? dataBR(d.data_ocorrido) : 'Não informado'}</dd></div>
          </dl>
          <div>
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Seu relato</p>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-stone-700">{d.descricao}</p>
          </div>
          <div className="rounded-xl bg-areia-50 p-4">
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Resposta do comitê de ética</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-700">{d.resposta ?? 'Ainda sem resposta. O prazo para a primeira análise é de até 10 dias úteis.'}</p>
          </div>
        </div>
      )}
    </li>
  )
}
