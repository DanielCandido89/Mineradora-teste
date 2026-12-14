// Cliente HTTP da API: coloca o token, trata erros e expiração de sessão.

// Endereço da API. Na Vercel, VITE_API_URL aponta para o Railway; no computador, '/api' passa pelo proxy do Vite.
const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

const CHAVE_TOKEN = 'serraAlta.token'

export const tokenStorage = {
  get: () => localStorage.getItem(CHAVE_TOKEN),
  set: (t) => localStorage.setItem(CHAVE_TOKEN, t),
  clear: () => localStorage.removeItem(CHAVE_TOKEN),
}

export class ApiError extends Error {
  constructor(status, corpo) {
    super(corpo?.erro ?? 'Não foi possível falar com o servidor')
    this.status = status
    this.detalhes = corpo?.detalhes ?? null // { campo: ['mensagem'] }
  }
}

async function requisicao(caminho, { method = 'GET', body } = {}) {
  const token = tokenStorage.get()
  let res
  try {
    res = await fetch(`${API_URL}${caminho}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, { erro: 'Servidor fora do ar. A API está rodando? (npm run dev)' })
  }

  // Token vencido: avisa o AuthContext para voltar ao login
  if (res.status === 401 && token) {
    tokenStorage.clear()
    window.dispatchEvent(new Event('auth:expirada'))
  }
  return res
}

export async function api(caminho, opcoes) {
  const res = await requisicao(caminho, opcoes)
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  return res.status === 204 ? null : res.json()
}

/** Baixa um arquivo protegido (ex.: CSV) usando o token. */
export async function baixarArquivo(caminho, nomeArquivo) {
  const res = await requisicao(caminho)
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  const url = URL.createObjectURL(await res.blob())
  const a = Object.assign(document.createElement('a'), { href: url, download: nomeArquivo })
  a.click()
  URL.revokeObjectURL(url)
}

/** Monta "?a=1&b=2" ignorando valores vazios. */
export function querystring(params) {
  const limpos = Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  return limpos.length ? `?${new URLSearchParams(limpos)}` : ''
}
