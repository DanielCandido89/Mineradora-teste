import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import Home from './pages/Home'

const Sobre = lazy(() => import('./pages/Sobre'))
const Operacoes = lazy(() => import('./pages/Operacoes'))
const Sustentabilidade = lazy(() => import('./pages/Sustentabilidade'))
const Seguranca = lazy(() => import('./pages/Seguranca'))
const Parceiros = lazy(() => import('./pages/Parceiros'))
const CanalDenuncias = lazy(() => import('./pages/CanalDenuncias'))
const Carreiras = lazy(() => import('./pages/Carreiras'))
const Entrar = lazy(() => import('./pages/Entrar'))
const EsqueciSenha = lazy(() => import('./pages/EsqueciSenha'))
const RedefinirSenha = lazy(() => import('./pages/RedefinirSenha'))
const MinhaArea = lazy(() => import('./pages/minha-area/MinhaArea'))
const Resumo = lazy(() => import('./pages/minha-area/Resumo'))
const Perfil = lazy(() => import('./pages/minha-area/Perfil'))
const VagasConta = lazy(() => import('./pages/minha-area/Vagas'))
const DenunciasConta = lazy(() => import('./pages/minha-area/Denuncias'))
const Contato = lazy(() => import('./pages/Contato'))
const NaoEncontrada = lazy(() => import('./pages/NaoEncontrada'))

export default function App() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-pedra-900" />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="sobre" element={<Sobre />} />
          <Route path="operacoes" element={<Operacoes />} />
          <Route path="sustentabilidade" element={<Sustentabilidade />} />
          <Route path="seguranca" element={<Seguranca />} />
          <Route path="parceiros" element={<Parceiros />} />
          <Route path="canal-de-denuncias" element={<CanalDenuncias />} />
          <Route path="carreiras" element={<Carreiras />} />
          <Route path="contato" element={<Contato />} />
          <Route path="entrar" element={<Entrar />} />
          <Route path="esqueci-senha" element={<EsqueciSenha />} />
          <Route path="redefinir-senha" element={<RedefinirSenha />} />
          <Route path="minha-area" element={<MinhaArea />}>
            <Route index element={<Resumo />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="vagas" element={<VagasConta />} />
            <Route path="denuncias" element={<DenunciasConta />} />
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
