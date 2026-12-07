import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Vazio } from './Estados'

/**
 * Tabela com ordenação por coluna e paginação.
 *
 * colunas: [{ chave, titulo, render?(linha), ordenar?(linha) => valor, alinhar?: 'right', className? }]
 * Uma coluna sem "titulo" e sem "chave" de ordenação não é ordenável (ex.: ações).
 */
export function DataTable({ colunas, linhas, porPagina = 15, vazio, chaveLinha = 'id', onLinhaClick, linhaClassName }) {
  const [ordem, setOrdem] = useState({ chave: null, direcao: 'asc' })
  const [pagina, setPagina] = useState(0)

  const ordenadas = useMemo(() => {
    if (!ordem.chave) return linhas
    const col = colunas.find((c) => c.chave === ordem.chave)
    const valorDe = col?.ordenar ?? ((l) => l[ordem.chave])
    const fator = ordem.direcao === 'asc' ? 1 : -1
    return [...linhas].sort((a, b) => {
      const va = valorDe(a)
      const vb = valorDe(b)
      if (va === vb) return 0
      if (va === null || va === undefined) return 1
      if (vb === null || vb === undefined) return -1
      return (typeof va === 'string' ? va.localeCompare(vb, 'pt-BR') : va - vb) * fator
    })
  }, [linhas, ordem, colunas])

  const totalPaginas = Math.max(1, Math.ceil(ordenadas.length / porPagina))
  const paginaAtual = Math.min(pagina, totalPaginas - 1) // se o filtro reduzir a lista
  const visiveis = ordenadas.slice(paginaAtual * porPagina, (paginaAtual + 1) * porPagina)

  const alternarOrdem = (chave) =>
    setOrdem((o) => (o.chave === chave ? { chave, direcao: o.direcao === 'asc' ? 'desc' : 'asc' } : { chave, direcao: 'asc' }))

  if (!linhas.length) return vazio ?? <Vazio titulo="Nenhum registro encontrado" texto="Ajuste os filtros ou cadastre um novo item." />

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs tracking-wide text-stone-500 uppercase">
              {colunas.map((c) => {
                const ordenavel = c.titulo && c.chave && c.ordenavel !== false
                const ativa = ordem.chave === c.chave
                const Icone = ativa ? (ordem.direcao === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
                return (
                  <th
                    key={c.chave ?? c.titulo ?? 'acoes'}
                    className={clsx('px-4 py-3 font-semibold whitespace-nowrap', c.alinhar === 'right' && 'text-right')}
                    aria-sort={ativa ? (ordem.direcao === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {ordenavel ? (
                      <button
                        type="button"
                        onClick={() => alternarOrdem(c.chave)}
                        className={clsx('inline-flex items-center gap-1 uppercase hover:text-stone-900', ativa && 'text-stone-900')}
                      >
                        {c.titulo}
                        <Icone className={clsx('size-3', !ativa && 'opacity-40')} aria-hidden />
                      </button>
                    ) : (
                      c.titulo
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {visiveis.map((linha) => (
              <tr
                key={linha[chaveLinha]}
                onClick={onLinhaClick ? () => onLinhaClick(linha) : undefined}
                className={clsx('transition-colors hover:bg-stone-50', onLinhaClick && 'cursor-pointer', linhaClassName?.(linha))}
              >
                {colunas.map((c) => (
                  <td
                    key={c.chave ?? c.titulo ?? 'acoes'}
                    className={clsx('px-4 py-3 align-middle', c.alinhar === 'right' && 'tabular text-right', c.className)}
                  >
                    {c.render ? c.render(linha) : (linha[c.chave] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPaginas > 1 && (
        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-sm text-stone-500">
          <span className="tabular">
            {paginaAtual * porPagina + 1}–{Math.min((paginaAtual + 1) * porPagina, ordenadas.length)} de {ordenadas.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="rounded-md p-1.5 hover:bg-stone-100 disabled:opacity-30"
              onClick={() => setPagina(paginaAtual - 1)}
              disabled={paginaAtual === 0}
              aria-label="Página anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="tabular px-2">
              {paginaAtual + 1} / {totalPaginas}
            </span>
            <button
              type="button"
              className="rounded-md p-1.5 hover:bg-stone-100 disabled:opacity-30"
              onClick={() => setPagina(paginaAtual + 1)}
              disabled={paginaAtual >= totalPaginas - 1}
              aria-label="Próxima página"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
