import { useState } from 'react'
import { Download, FileText, Mountain, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../components/ui/Button'
import { Campo, Select } from '../components/ui/Campos'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { baixarArquivo } from '../lib/api'
import { mesLongo } from '../lib/format'

/** Os últimos 12 meses fechados + o mês atual, do mais novo para o mais antigo: ['2026-12', '2026-11', ...] */
function mesesDisponiveis() {
  const hoje = new Date()
  return Array.from({ length: 13 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

export default function Relatorios() {
  const { pode } = useAuth()
  const meses = mesesDisponiveis()
  const [mes, setMes] = useState(meses[1]) // padrão: o último mês fechado
  const [baixando, setBaixando] = useState(false)

  // O PDF traz só o que o perfil pode ver (a API decide; aqui é só para avisar antes)
  const secoes = [
    pode('financeiro') && { icone: Wallet, titulo: 'Financeiro', texto: 'Receitas, despesas, resultado e margem; comparação com o mês anterior; resultado por unidade; receitas e despesas por categoria; as 5 maiores despesas.' },
    pode('producao') && { icone: Mountain, titulo: 'Produção', texto: 'Toneladas do mês e dos 6 meses anteriores; produção, teor médio e variação por unidade; situação dos equipamentos e manutenções feitas no mês.' },
  ].filter(Boolean)

  const baixar = async () => {
    setBaixando(true)
    try {
      await baixarArquivo(`/relatorios/mensal.pdf?mes=${mes}`, `relatorio-${mes}.pdf`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBaixando(false)
    }
  }

  return (
    <>
      <PageHeader titulo="Relatórios" descricao="Relatório mensal em PDF, pronto para imprimir ou enviar por e-mail." />

      <div className="card max-w-2xl p-6">
        <div className="flex items-start gap-4">
          <span className="rounded-xl bg-ocre-50 p-3 text-ocre-600">
            <FileText className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">Relatório mensal</h2>
            <p className="mt-1 text-sm text-stone-500">Escolha o mês e baixe o PDF.</p>

            <div className="mt-5 flex flex-wrap items-end gap-3">
              <Campo rotulo="Mês" htmlFor="mes">
                <Select
                  id="mes"
                  className="w-56"
                  value={mes}
                  onChange={(e) => setMes(e.target.value)}
                  opcoes={meses.map((m, i) => ({ valor: m, rotulo: `${mesLongo(m)}${i === 0 ? ' (em andamento)' : ''}` }))}
                />
              </Campo>
              <Button icone={Download} carregando={baixando} onClick={baixar}>
                Baixar PDF
              </Button>
            </div>
            {mes === meses[0] && (
              <p className="mt-2 text-xs text-amber-700">O mês atual ainda não terminou: os números do PDF são parciais.</p>
            )}

            <h3 className="mt-6 text-xs font-semibold tracking-wide text-stone-500 uppercase">O que vem no PDF</h3>
            <ul className="mt-2 space-y-3">
              {secoes.map(({ icone: Icone, titulo, texto }) => (
                <li key={titulo} className="flex gap-3">
                  <Icone className="mt-0.5 size-4 shrink-0 text-stone-400" aria-hidden />
                  <p className="text-sm text-stone-600">
                    <span className="font-medium text-stone-800">{titulo}:</span> {texto}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
