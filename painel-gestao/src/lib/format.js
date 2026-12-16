const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlCompactoFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })
const numFmt = new Intl.NumberFormat('pt-BR')
const compactoFmt = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const pctFmt = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const pctSimplesFmt = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

export const brl = (v) => brlFmt.format(v ?? 0)
export const brlCompacto = (v) => brlCompactoFmt.format(v ?? 0)
export const numero = (v) => numFmt.format(v ?? 0)
export const compacto = (v) => compactoFmt.format(v ?? 0)
export const toneladas = (v) => `${compactoFmt.format(v ?? 0)} t`
export const variacaoPct = (v) => (v === null || v === undefined ? '—' : pctFmt.format(v))
export const pct = (v) => pctSimplesFmt.format(v ?? 0)

/** '2026-12-04' -> '04/12/2026' */
export function data(iso) {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

/** '2026-12-04 10:30:00' -> '04/12 10:30' */
export function dataHora(iso) {
  if (!iso) return '—'
  const [dia, hora = ''] = iso.split(/[ T]/)
  const [, m, d] = dia.split('-')
  return `${d}/${m} ${hora.slice(0, 5)}`
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** '2026-11' -> 'nov/26' */
export function mesCurto(chave) {
  const [a, m] = chave.split('-')
  return `${MESES[Number(m) - 1]}/${a.slice(2)}`
}

/** '2026-11' -> 'novembro de 2026' */
export function mesLongo(chave) {
  const [a, m] = chave.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

const pad = (n) => String(n).padStart(2, '0')
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hojeISO = () => toISODate(new Date())

/** Primeiro e último dia de um mês relativo ao atual (0 = este mês, -1 = anterior) */
export function intervaloMes(deslocamento = 0) {
  const h = new Date()
  return {
    inicio: toISODate(new Date(h.getFullYear(), h.getMonth() + deslocamento, 1)),
    fim: toISODate(new Date(h.getFullYear(), h.getMonth() + deslocamento + 1, 0)),
  }
}

/** Deixa o texto em minúsculas e sem acentos, para a busca achar "João" digitando "joao". */
export const semAcento = (texto = '') => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** O termo digitado aparece em algum dos textos? (Termo vazio = tudo aparece.) */
export const contemTermo = (termo, ...textos) => {
  const t = semAcento(termo.trim())
  return !t || textos.some((texto) => semAcento(texto ?? '').includes(t))
}

export const iniciais = (nome = '') =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
