import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useRevelar } from '../hooks/useRevelar'
import { Cabecalho } from './Cabecalho'
import { Rodape } from './Rodape'

export function Layout() {
  const { pathname, hash } = useLocation()
  useRevelar()

  // Ao trocar de página, volta ao topo. Com #ancora (ex.: /parceiros#saude), rola até
  // a seção, esperando alguns quadros porque a página pode estar carregando (lazy).
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    let tentativas = 0
    let quadro
    const procurar = () => {
      const alvo = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (alvo) alvo.scrollIntoView({ behavior: 'smooth' })
      else if (tentativas++ < 60) quadro = requestAnimationFrame(procurar)
    }
    procurar()
    return () => cancelAnimationFrame(quadro)
  }, [pathname, hash])

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo">
        <Outlet />
      </main>
      <Rodape />
    </>
  )
}
