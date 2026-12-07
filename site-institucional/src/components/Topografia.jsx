/**
 * Fundo decorativo de curvas de nível (como num mapa topográfico).
 * Gerado por código: cada curva é uma elipse deformada por senos.
 */
export function Topografia({ className = '', curvas = 18, cx = 0.72, cy = 0.55 }) {
  const largura = 1200
  const altura = 800
  const caminhos = Array.from({ length: curvas }, (_, i) => {
    const r = 40 + i * 34
    const pontos = []
    for (let a = 0; a <= 360; a += 6) {
      const rad = (a * Math.PI) / 180
      const deformacao = 1 + 0.18 * Math.sin(3 * rad + i * 0.35) + 0.08 * Math.cos(5 * rad - i * 0.2)
      pontos.push([largura * cx + Math.cos(rad) * r * 1.35 * deformacao, altura * cy + Math.sin(rad) * r * deformacao])
    }
    return 'M' + pontos.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z'
  })

  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
      {caminhos.map((d, i) => (
        <path key={i} d={d} stroke="currentColor" strokeWidth={i % 5 === 0 ? 1.4 : 0.7} />
      ))}
    </svg>
  )
}
