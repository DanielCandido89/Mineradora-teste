import { useEffect } from 'react'
import { useLocation } from 'react-router'

/**
 * Observa todos os elementos com o atributo data-revelar e adiciona a classe
 * "visivel" quando entram na tela (animação de entrada via CSS).
 */
export function useRevelar() {
  const { pathname } = useLocation()

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add('visivel')
            observador.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )

    const observarNovos = () =>
      document.querySelectorAll('[data-revelar]:not(.visivel)').forEach((el) => observador.observe(el))
    observarNovos()

    // Conteúdo que chega depois (ex.: vagas da API) também é observado
    const mutacoes = new MutationObserver(observarNovos)
    mutacoes.observe(document.body, { childList: true, subtree: true })

    return () => {
      observador.disconnect()
      mutacoes.disconnect()
    }
  }, [pathname])
}
