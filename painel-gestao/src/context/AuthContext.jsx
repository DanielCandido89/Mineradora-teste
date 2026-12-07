import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { PERMISSOES } from '@serra-alta/shared'
import { api, tokenStorage } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [usuario, setUsuario] = useState(null)
  // "carregando" só na primeira vez, enquanto confere se o token salvo ainda vale
  const [carregando, setCarregando] = useState(() => Boolean(tokenStorage.get()))

  useEffect(() => {
    if (!tokenStorage.get()) return
    api('/auth/me')
      .then(setUsuario)
      .catch(() => tokenStorage.clear())
      .finally(() => setCarregando(false))
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUsuario(null)
    queryClient.clear() // descarta dados em cache do usuário anterior
  }, [queryClient])

  // Disparado pelo cliente da API quando o servidor responde 401
  useEffect(() => {
    window.addEventListener('auth:expirada', logout)
    return () => window.removeEventListener('auth:expirada', logout)
  }, [logout])

  const login = useCallback(async (email, senha) => {
    const { token, usuario } = await api('/auth/login', { method: 'POST', body: { email, senha } })
    tokenStorage.set(token)
    setUsuario(usuario)
    return usuario
  }, [])

  const pode = useCallback((modulo) => Boolean(usuario && PERMISSOES[modulo]?.includes(usuario.papel)), [usuario])

  const valor = useMemo(() => ({ usuario, carregando, login, logout, pode }), [usuario, carregando, login, logout, pode])
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
