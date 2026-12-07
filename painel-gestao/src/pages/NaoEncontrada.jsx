import { Link } from 'react-router'

export default function NaoEncontrada() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-10 text-center">
      <p className="font-display text-5xl font-bold text-ocre-500">404</p>
      <h1 className="mt-2 text-lg font-semibold">Página não encontrada</h1>
      <p className="mt-1 text-sm text-stone-500">Esse endereço não existe no painel.</p>
      <Link to="/" className="mt-6 inline-flex h-10 items-center rounded-lg bg-ocre-500 px-4 text-sm font-medium text-white hover:bg-ocre-600">
        Voltar à visão geral
      </Link>
    </div>
  )
}
