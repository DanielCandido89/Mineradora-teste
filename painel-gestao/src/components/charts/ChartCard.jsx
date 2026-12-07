import { useState } from 'react'
import clsx from 'clsx'
import { ChartColumn, Table2 } from 'lucide-react'

/**
 * Moldura de gráfico com alternância "Gráfico | Tabela".
 * A tabela garante leitura para quem não distingue bem as cores (e para conferir números exatos).
 *
 * tabela: { colunas: [{ titulo, valor(linha), alinhar? }], linhas: [] }
 */
export function ChartCard({ titulo, descricao, legenda, tabela, acoes, className, children }) {
  const [modo, setModo] = useState('grafico')

  return (
    <section className={clsx('card flex flex-col p-5', className)}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{titulo}</h2>
          {descricao && <p className="mt-0.5 text-xs text-stone-500">{descricao}</p>}
        </div>
        <div className="flex items-center gap-2">
          {acoes}
          {tabela && (
            <div className="flex rounded-lg border border-stone-200 p-0.5" role="group" aria-label="Modo de exibição">
              {[
                ['grafico', ChartColumn, 'Gráfico'],
                ['tabela', Table2, 'Tabela'],
              ].map(([valor, Icone, rotulo]) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => setModo(valor)}
                  aria-pressed={modo === valor}
                  title={rotulo}
                  className={clsx('rounded-md p-1.5', modo === valor ? 'bg-stone-100 text-stone-900' : 'text-stone-400 hover:text-stone-700')}
                >
                  <Icone className="size-4" aria-hidden />
                  <span className="sr-only">{rotulo}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {legenda && modo === 'grafico' && <div className="mb-3">{legenda}</div>}

      {modo === 'grafico' || !tabela ? (
        <div className="min-h-0 flex-1">{children}</div>
      ) : (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-stone-200 text-xs text-stone-500 uppercase">
                {tabela.colunas.map((c) => (
                  <th key={c.titulo} className={clsx('px-2 py-2 font-semibold', c.alinhar === 'right' ? 'text-right' : 'text-left')}>
                    {c.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {tabela.linhas.map((linha, i) => (
                <tr key={i}>
                  {tabela.colunas.map((c) => (
                    <td key={c.titulo} className={clsx('px-2 py-1.5', c.alinhar === 'right' && 'tabular text-right')}>
                      {c.valor(linha)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/** Legenda: quadradinho da cor + nome. Texto sempre na cor do texto, não da série. */
export function Legenda({ itens }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: i.cor }} aria-hidden />
          {i.nome}
        </li>
      ))}
    </ul>
  )
}
