import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { RotaProtegida } from './components/layout/RotaProtegida'
import { Carregando } from './components/ui/Estados'
import Login from './pages/Login'

// Cada página é carregada só quando for aberta (code splitting)
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Financeiro = lazy(() => import('./pages/Financeiro'))
const Producao = lazy(() => import('./pages/Producao'))
const Equipamentos = lazy(() => import('./pages/Equipamentos'))
const Funcionarios = lazy(() => import('./pages/Funcionarios'))
const Vagas = lazy(() => import('./pages/Vagas'))
const Mensagens = lazy(() => import('./pages/Mensagens'))
const Denuncias = lazy(() => import('./pages/Denuncias'))
const Candidaturas = lazy(() => import('./pages/Candidaturas'))
const Usuarios = lazy(() => import('./pages/Usuarios'))
const Atividades = lazy(() => import('./pages/Atividades'))
const Relatorios = lazy(() => import('./pages/Relatorios'))
const NaoEncontrada = lazy(() => import('./pages/NaoEncontrada'))
const EsqueciSenha = lazy(() => import('./pages/EsqueciSenha'))
const RedefinirSenha = lazy(() => import('./pages/RedefinirSenha'))

const protegida = (modulo, Pagina) => (
  <RotaProtegida modulo={modulo}>
    <Suspense fallback={<Carregando />}>
      <Pagina />
    </Suspense>
  </RotaProtegida>
)

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/esqueci-senha" element={<Suspense fallback={<Carregando />}><EsqueciSenha /></Suspense>} />
      <Route path="/redefinir-senha" element={<Suspense fallback={<Carregando />}><RedefinirSenha /></Suspense>} />
      <Route
        element={
          <RotaProtegida>
            <AppLayout />
          </RotaProtegida>
        }
      >
        <Route index element={protegida('dashboard', Dashboard)} />
        <Route path="financeiro" element={protegida('financeiro', Financeiro)} />
        <Route path="producao" element={protegida('producao', Producao)} />
        <Route path="equipamentos" element={protegida('equipamentos', Equipamentos)} />
        <Route path="funcionarios" element={protegida('funcionarios', Funcionarios)} />
        <Route path="vagas" element={protegida('vagas', Vagas)} />
        <Route path="mensagens" element={protegida('contatos', Mensagens)} />
        <Route path="candidaturas" element={protegida('candidaturas', Candidaturas)} />
        <Route path="denuncias" element={protegida('denuncias', Denuncias)} />
        <Route path="usuarios" element={protegida('usuarios', Usuarios)} />
        <Route path="atividades" element={protegida('atividades', Atividades)} />
        <Route path="relatorios" element={protegida('relatorios', Relatorios)} />
        <Route path="*" element={protegida(null, NaoEncontrada)} />
      </Route>
    </Routes>
  )
}
