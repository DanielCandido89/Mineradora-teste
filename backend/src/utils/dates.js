const pad = (n) => String(n).padStart(2, '0')

/** Date -> 'AAAA-MM-DD' no horário local */
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const hojeISO = () => toISODate(new Date())

export function somarDias(dataISO, dias) {
  const [a, m, d] = dataISO.split('-').map(Number)
  return toISODate(new Date(a, m - 1, d + dias))
}
