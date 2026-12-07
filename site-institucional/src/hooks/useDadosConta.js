import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

/**
 * Busca dados privados da conta (ex.: '/conta/me/candidaturas').
 * Sem cache, ao contrário do useApi: são dados que mudam com as ações da pessoa.
 * Retorna { dados, carregando, erro, recarregar }.
 */
export function useDadosConta(caminho) {
  const [estado, setEstado] = useState({ dados: undefined, carregando: true, erro: null })
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    api(caminho, { signal: controle.signal })
      .then((dados) => setEstado({ dados, carregando: false, erro: null }))
      .catch((erro) => {
        if (erro.name !== 'AbortError') setEstado((e) => ({ ...e, carregando: false, erro }))
      })
    return () => controle.abort()
  }, [caminho, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  return { ...estado, recarregar }
}
