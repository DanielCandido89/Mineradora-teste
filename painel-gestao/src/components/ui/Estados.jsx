import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react'
import { Button } from './Button'

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-stone-500" role="status">
      <LoaderCircle className="size-5 animate-spin text-ocre-500" aria-hidden />
      {texto}
    </div>
  )
}

export function Vazio({ titulo = 'Nada por aqui', texto, acao }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="rounded-full bg-stone-100 p-3 text-stone-400">
        <Inbox className="size-6" aria-hidden />
      </span>
      <p className="mt-3 font-medium text-stone-700">{titulo}</p>
      {texto && <p className="mt-1 max-w-sm text-sm text-stone-500">{texto}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  )
}

export function Erro({ erro, onTentarNovamente }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <CircleAlert className="size-8 text-red-500" aria-hidden />
      <p className="mt-3 font-medium text-stone-800">Não foi possível carregar</p>
      <p className="mt-1 text-sm text-stone-500">{erro?.message}</p>
      {onTentarNovamente && (
        <Button variante="secundario" className="mt-4" onClick={onTentarNovamente}>
          Tentar novamente
        </Button>
      )}
    </div>
  )
}
