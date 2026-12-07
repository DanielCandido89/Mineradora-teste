import { useEffect, useRef } from 'react'
import clsx from 'clsx'
import { X } from 'lucide-react'

/**
 * Janela modal usando o <dialog> nativo do HTML
 * (o navegador cuida do foco, da tecla Esc e do fundo escurecido).
 */
export function Modal({ aberto, onFechar, titulo, descricao, largura = 'max-w-lg', children, rodape }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (aberto && !dialog.open) dialog.showModal()
    if (!aberto && dialog.open) dialog.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => e.target === ref.current && onFechar()} // clique fora fecha
      className={clsx(
        'm-auto w-[calc(100%-2rem)] rounded-2xl bg-white p-0 text-stone-800 shadow-2xl backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px]',
        largura,
      )}
    >
      {aberto && (
        <div className="flex max-h-[85vh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold">{titulo}</h2>
              {descricao && <p className="mt-0.5 text-sm text-stone-500">{descricao}</p>}
            </div>
            <button type="button" onClick={onFechar} className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Fechar">
              <X className="size-5" />
            </button>
          </header>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {rodape && <footer className="flex justify-end gap-2 border-t border-stone-200 bg-stone-50 px-6 py-3">{rodape}</footer>}
        </div>
      )}
    </dialog>
  )
}
