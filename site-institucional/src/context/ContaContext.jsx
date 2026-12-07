import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, tokenConta } from '../lib/api'

const ContaContext = createContext(null)

/**
 * Sessão da área do candidato.
 * conta: dados da pessoa logada (ou null) · carregando: true enquanto confere o token salvo.
 */
export function ContaProvider({ children }) {
  const [conta, setConta] = useState(null)
  const [carregando, setCarregando] = useState(() => Boolean(tokenConta.ler()))

  // Ao abrir o site com um token salvo, confere se ele ainda vale
  useEffect(() => {
    if (!tokenConta.ler()) return
    api('/conta/me')
      .then(setConta)
      .catch(() => tokenConta.apagar())
      .finally(() => setCarregando(false))
  }, [])

  const iniciarSessao = useCallback(({ token, conta: nova }) => {
    tokenConta.salvar(token)
    setConta(nova)
    return nova
  }, [])

  const entrar = useCallback((email, senha) => api('/conta/login', { method: 'POST', body: { email, senha } }).then(iniciarSessao), [iniciarSessao])
  const cadastrar = useCallback((dados) => api('/conta/cadastro', { method: 'POST', body: dados }).then(iniciarSessao), [iniciarSessao])
  const sair = useCallback(() => {
    tokenConta.apagar()
    setConta(null)
  }, [])

  const valor = useMemo(
    () => ({ conta, carregando, entrar, cadastrar, sair, atualizarConta: setConta }),
    [conta, carregando, entrar, cadastrar, sair],
  )
  return <ContaContext.Provider value={valor}>{children}</ContaContext.Provider>
}

export const useConta = () => useContext(ContaContext)
