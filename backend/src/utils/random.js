/**
 * Gerador de números aleatórios com "semente" (mulberry32).
 * Mesma semente = mesmos dados de exemplo toda vez que o seed roda.
 */
export function criarRandom(semente = 42) {
  let a = semente >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    entre: (min, max) => min + next() * (max - min),
    inteiro: (min, max) => Math.floor(min + next() * (max - min + 1)),
    escolher: (lista) => lista[Math.floor(next() * lista.length)],
    chance: (p) => next() < p,
  }
}
