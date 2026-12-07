import { Navigate, useLocation } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Carregando } from '../ui/Estados'

/** Só deixa passar quem está logado (e, se informado, tem acesso ao módulo). */
export function RotaProtegida({ modulo, children }) {
  const { usuario, carregando, pode } = useAuth()
  const location = useLocation()

  if (carregando) return <Carregando texto="Verificando sessão..." />
  if (!usuario) return <Navigate to="/login" replace state={{ de: location.pathname }} />

  if (modulo && !pode(modulo)) {
    return (
      <div className="card mx-auto mt-10 max-w-md p-8 text-center">
        <ShieldAlert className="mx-auto size-10 text-amber-500" aria-hidden />
        <h1 className="mt-3 text-lg font-semibold">Acesso restrito</h1>
        <p className="mt-1 text-sm text-stone-500">Seu perfil não tem permissão para abrir este módulo.</p>
      </div>
    )
  }
  return children
}
