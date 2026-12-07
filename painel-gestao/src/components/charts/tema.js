// Configuração visual compartilhada pelos gráficos (Recharts)

// Ordem fixa das cores categóricas (validada para daltonismo). Nunca reordenar por ranking.
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600']

// Cor de cada unidade segue o ID dela, não a posição no gráfico
export const corDaUnidade = (id) => SERIES[(id - 1) % SERIES.length]

export const eixo = {
  stroke: '#a8a29e',
  tick: { fill: '#78716c', fontSize: 12 },
  tickLine: false,
  axisLine: false,
}

export const grade = { stroke: '#e7e5e4', strokeDasharray: '0', vertical: false }

export const cursorBarra = { fill: '#f5f5f4' }
export const cursorLinha = { stroke: '#a8a29e', strokeWidth: 1 }
