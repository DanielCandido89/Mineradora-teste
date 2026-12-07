import { Pencil, Trash2 } from 'lucide-react'

/** Botões de editar/excluir no fim de cada linha da tabela. */
export function AcoesLinha({ onEditar, onExcluir, children }) {
  return (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {children}
      {onEditar && (
        <button type="button" onClick={onEditar} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700" title="Editar" aria-label="Editar">
          <Pencil className="size-4" />
        </button>
      )}
      {onExcluir && (
        <button type="button" onClick={onExcluir} className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600" title="Excluir" aria-label="Excluir">
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  )
}
