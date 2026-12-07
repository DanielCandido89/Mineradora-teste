import { useEffect, useState } from 'react'
import { api } from '../lib/api'

// Cache simples em memória: voltar a uma página não refaz a mesma requisição
const cache = new Map()

/** Busca dados da API pública. Retorna { dados, carregando, erro }. */
export function useApi(caminho) {
  const [estado, setEstado] = useState(() => ({ dados: cache.get(caminho), carregando: !cache.has(caminho), erro: null }))

  useEffect(() => {
    if (cache.has(caminho)) return
    const controle = new AbortController() // cancela se o componente sair da tela antes da resposta
    api(caminho, { signal: controle.signal })
      .then((dados) => {
        cache.set(caminho, dados)
        setEstado({ dados, carregando: false, erro: null })
      })
      .catch((erro) => {
        if (erro.name !== 'AbortError') setEstado({ dados: undefined, carregando: false, erro })
      })
    return () => controle.abort()
  }, [caminho])

  return estado
}
