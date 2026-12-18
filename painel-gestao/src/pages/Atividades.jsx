import { useDeferredValue, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { MODULOS_ATIVIDADE } from '@serra-alta/shared'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Busca, Select } from '../components/ui/Campos'
import { DataTable } from '../components/ui/DataTable'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { PageHeader } from '../components/ui/PageHeader'
import { useLista } from '../hooks/useRecurso'
import { baixarArquivo, querystring } from '../lib/api'
import { contemTermo, data } from '../lib/format'

const RECURSO = '/atividades'

// Etiqueta de cada ação (o "tom" é a cor; o texto sempre acompanha)
const ACOES = {
  criou: { rotulo: 'Criou', tom: 'bom' },
  editou: { rotulo: 'Editou', tom: 'neutro' },
  excluiu: { rotulo: 'Excluiu', tom: 'critico' },
  abriu: { rotulo: 'Abriu', tom: 'bom' },
  fechou: { rotulo: 'Fechou', tom: 'atencao' },
  manutencao: { rotulo: 'Manutenção', tom: 'neutro' },
  convite: { rotulo: 'Convite', tom: 'info' },
  entrou: { rotulo: 'Entrou', tom: 'info' },
  trocou_senha: { rotulo: 'Senha', tom: 'info' },
}

const opcoesModulo = Object.entries(MODULOS_ATIVIDADE).map(([valor, rotulo]) => ({ valor, rotulo }))

/** '2026-12-17 10:30:00' -> '17/12/2026 10:30' */
const quando = (texto) => `${data(texto)} ${texto.slice(11, 16)}`

export default function Atividades() {
  const [filtro, setFiltro] = useState({ usuario_id: '', modulo: '', inicio: '', fim: '', busca: '' })
  const busca = useDeferredValue(filtro.busca) // não trava a digitação
  const mudar = (campo) => (e) => setFiltro((f) => ({ ...f, [campo]: e.target.value }))

  // Pessoa, módulo e período são filtrados na API; a busca por texto, aqui no navegador
  const params = querystring({ usuario_id: filtro.usuario_id, modulo: filtro.modulo, inicio: filtro.inicio, fim: filtro.fim })
  const lista = useLista(RECURSO, params)
  const usuarios = useLista('/usuarios')

  const atividades = useMemo(
    () => (lista.data ?? []).filter((a) => contemTermo(busca, a.descricao, a.usuario_nome)),
    [lista.data, busca],
  )

  const exportar = () =>
    baixarArquivo(`${RECURSO}/export.csv${querystring({ ...filtro, busca: filtro.busca.trim() })}`, 'atividades.csv')
      .catch((e) => toast.error(e.message))

  const colunas = [
    { chave: 'criado_em', titulo: 'Quando', render: (a) => <span className="tabular whitespace-nowrap text-stone-500">{quando(a.criado_em)}</span> },
    { chave: 'usuario_nome', titulo: 'Quem', render: (a) => <span className="whitespace-nowrap font-medium">{a.usuario_nome}</span> },
    {
      chave: 'acao',
      titulo: 'Ação',
      render: (a) => {
        const acao = ACOES[a.acao] ?? { rotulo: a.acao, tom: 'neutro' }
        return <Badge tom={acao.tom}>{acao.rotulo}</Badge>
      },
    },
    { chave: 'modulo', titulo: 'Módulo', render: (a) => <span className="whitespace-nowrap text-stone-600">{MODULOS_ATIVIDADE[a.modulo] ?? a.modulo}</span> },
    { chave: 'descricao', titulo: 'O que aconteceu', render: (a) => <span className="text-stone-800">{a.descricao}</span> },
  ]

  if (lista.isLoading) return <Carregando />
  if (lista.error) return <Erro erro={lista.error} onTentarNovamente={lista.refetch} />

  return (
    <>
      <PageHeader titulo="Histórico de atividades" descricao="Quem fez o quê no painel, e quando. Mostra as 1.000 ações mais recentes do filtro.">
        <Button variante="secundario" icone={Download} onClick={exportar}>
          Exportar CSV
        </Button>
      </PageHeader>

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <Busca placeholder="Buscar no histórico" value={filtro.busca} onChange={mudar('busca')} className="w-64" aria-label="Buscar no histórico" />
        <Select
          opcoes={(usuarios.data ?? []).map((u) => ({ valor: u.id, rotulo: u.nome }))}
          vazio="Todas as pessoas"
          value={filtro.usuario_id}
          onChange={mudar('usuario_id')}
          className="w-48"
          aria-label="Pessoa"
        />
        <Select opcoes={opcoesModulo} vazio="Todos os módulos" value={filtro.modulo} onChange={mudar('modulo')} className="w-44" aria-label="Módulo" />
        <div>
          <label htmlFor="inicio" className="label">De</label>
          <input id="inicio" type="date" className="input w-40" value={filtro.inicio} onChange={mudar('inicio')} />
        </div>
        <div>
          <label htmlFor="fim" className="label">Até</label>
          <input id="fim" type="date" className="input w-40" value={filtro.fim} onChange={mudar('fim')} />
        </div>
      </div>

      <div className="card overflow-hidden">
        <DataTable
          colunas={colunas}
          linhas={atividades}
          porPagina={25}
          vazio={<Vazio titulo="Nenhuma atividade" texto="Nada corresponde aos filtros. As ações aparecem aqui a partir de agora." />}
        />
      </div>
    </>
  )
}
