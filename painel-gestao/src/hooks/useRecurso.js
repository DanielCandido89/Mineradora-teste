import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '../lib/api'

/**
 * Hooks de dados para um recurso da API (ex.: '/funcionarios').
 * O React Query guarda as respostas em cache e recarrega após salvar/excluir.
 */
export function useLista(recurso, params = '') {
  return useQuery({
    queryKey: [recurso, params],
    queryFn: () => api(`${recurso}${params}`),
    placeholderData: keepPreviousData, // ao trocar filtro, mantém a lista anterior até chegar a nova
  })
}

function useInvalidar(recurso) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [recurso] })
    qc.invalidateQueries({ queryKey: ['/dashboard'] })
  }
}

/** Cria (sem id) ou atualiza (com id). */
export function useSalvar(recurso, { mensagem = 'Salvo com sucesso' } = {}) {
  const invalidar = useInvalidar(recurso)
  return useMutation({
    mutationFn: ({ id, dados }) => api(id ? `${recurso}/${id}` : recurso, { method: id ? 'PUT' : 'POST', body: dados }),
    onSuccess: () => {
      invalidar()
      toast.success(mensagem)
    },
  })
}

export function useExcluir(recurso, { mensagem = 'Excluído' } = {}) {
  const invalidar = useInvalidar(recurso)
  return useMutation({
    mutationFn: (id) => api(`${recurso}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidar()
      toast.success(mensagem)
    },
    onError: (e) => toast.error(e.message),
  })
}

/** Ação avulsa (PATCH/POST em uma sub-rota), ex.: marcar como lido. */
export function useAcao(recurso, montar, { mensagem } = {}) {
  const invalidar = useInvalidar(recurso)
  return useMutation({
    mutationFn: (arg) => {
      const { caminho, method = 'PATCH', body } = montar(arg)
      return api(`${recurso}${caminho}`, { method, body })
    },
    onSuccess: () => {
      invalidar()
      if (mensagem) toast.success(mensagem)
    },
    onError: (e) => toast.error(e.message),
  })
}

export const useUnidades = () => useQuery({ queryKey: ['/unidades'], queryFn: () => api('/unidades'), staleTime: 5 * 60_000 })
