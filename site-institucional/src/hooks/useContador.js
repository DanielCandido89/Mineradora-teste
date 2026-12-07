import { useEffect, useRef, useState } from 'react'

/** Anima um número de 0 até "alvo" quando o elemento aparece na tela. */
export function useContador(alvo, duracao = 1600) {
  const ref = useRef(null)
  const [valor, setValor] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el || alvo === undefined || alvo === null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValor(alvo)
      return
    }

    let quadro
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return
      observador.disconnect()
      const inicio = performance.now()
      const passo = (agora) => {
        const t = Math.min((agora - inicio) / duracao, 1)
        const suave = 1 - Math.pow(1 - t, 3) // easeOutCubic
        setValor(alvo * suave)
        if (t < 1) quadro = requestAnimationFrame(passo)
      }
      quadro = requestAnimationFrame(passo)
    })
    observador.observe(el)

    return () => {
      observador.disconnect()
      cancelAnimationFrame(quadro)
    }
  }, [alvo, duracao])

  return [ref, valor]
}
