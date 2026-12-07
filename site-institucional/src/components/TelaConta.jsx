import { Topografia } from './Topografia'

/** Fundo escuro com um cartão branco no meio. Usado nas telas de "Esqueceu a senha?". */
export function TelaConta({ titulo, subtitulo, children }) {
  return (
    <section className="relative overflow-hidden bg-pedra-900 pt-32 pb-24">
      <Topografia className="text-white/[0.06]" cx={0.15} cy={0.8} />
      <div className="container-site relative flex justify-center">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-black/30 sm:p-10" data-revelar>
          <p className="tag text-ocre-600">Área do candidato</p>
          <h1 className="mt-3 text-2xl font-extrabold text-pedra-900 sm:text-3xl">{titulo}</h1>
          {subtitulo && <p className="mt-2 text-sm text-stone-500">{subtitulo}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  )
}
