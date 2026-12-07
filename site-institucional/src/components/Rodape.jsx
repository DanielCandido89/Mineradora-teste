import { Link } from 'react-router'
import { HardHat, Handshake, Mail, MapPin, Phone, ShieldAlert, UserRound } from 'lucide-react'
import { EMPRESA } from '../data/conteudo'
import { LINKS } from './Cabecalho'
import { Logo } from './Logo'

const ETICA = [
  { para: '/canal-de-denuncias', rotulo: 'Canal de denúncias', icone: ShieldAlert },
  { para: '/canal-de-denuncias?aba=acompanhar', rotulo: 'Acompanhar protocolo', icone: ShieldAlert },
  { para: '/seguranca', rotulo: 'Segurança do trabalho', icone: HardHat },
  { para: '/parceiros', rotulo: 'Nossos parceiros', icone: Handshake },
  { para: '/minha-area', rotulo: 'Área do candidato', icone: UserRound },
]

export function Rodape() {
  return (
    <footer className="bg-pedra-950 text-stone-400">
      <div className="container-site grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Mineração de ferro, cobre e ouro com segurança, tecnologia e respeito ao território desde {EMPRESA.fundacao}.
          </p>
        </div>
        <nav aria-label="Rodapé">
          <p className="mb-3 text-xs font-semibold tracking-widest text-stone-500 uppercase">Navegação</p>
          <ul className="space-y-2 text-sm">
            {LINKS.map((l) => (
              <li key={l.para}>
                <Link to={l.para} className="hover:text-white">{l.rotulo}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Ética e conformidade">
          <p className="mb-3 text-xs font-semibold tracking-widest text-stone-500 uppercase">Ética e conformidade</p>
          <ul className="space-y-2 text-sm">
            {ETICA.map(({ para, rotulo, icone: Icone }) => (
              <li key={para}>
                <Link to={para} className="inline-flex items-center gap-2 hover:text-white">
                  <Icone className="size-3.5 text-ocre-500" aria-hidden /> {rotulo}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-56 text-xs leading-relaxed text-stone-500">Denúncias podem ser anônimas. Retaliação a denunciantes é proibida.</p>
        </nav>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-widest text-stone-500 uppercase">Fale conosco</p>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-ocre-500" aria-hidden />{EMPRESA.sede}</li>
            <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-ocre-500" aria-hidden />{EMPRESA.telefone}</li>
            <li className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-ocre-500" aria-hidden />{EMPRESA.email}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5">
        <div className="container-site flex flex-col gap-2 py-5 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {EMPRESA.nome}: empresa fictícia criada para estudo. Nenhuma informação aqui é real.</p>
          <p>
            Site criado por <span className="font-semibold text-stone-300">Daniel Ribeiro</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
