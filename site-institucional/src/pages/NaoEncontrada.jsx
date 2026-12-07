import { Link } from 'react-router'
import { Seo } from '../components/Seo'
import { Topografia } from '../components/Topografia'

export default function NaoEncontrada() {
  return (
    <section className="relative flex min-h-[80vh] items-center overflow-hidden bg-pedra-900 pt-24 text-stone-400">
      <Seo titulo="Página não encontrada" />
      <Topografia className="text-white/[0.06]" />
      <div className="container-site relative">
        <p className="font-display text-8xl font-black text-ocre-500">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white">Cavamos fundo, mas essa página não existe.</h1>
        <Link to="/" className="btn btn-primario mt-8">Voltar ao início</Link>
      </div>
    </section>
  )
}
