export class ApiError extends Error {
  constructor(status, corpo) {
    super(corpo?.erro ?? 'Não foi possível conectar. Tente novamente em instantes.')
    this.status = status
    this.detalhes = corpo?.detalhes ?? null
  }
}

// Endereço da API. Na Vercel, VITE_API_URL aponta para o Railway; no computador, '/api' passa pelo proxy do Vite.
const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

// Token da conta do site (área do candidato). Não tem relação com o login do painel.
const CHAVE_TOKEN = 'serraAlta.conta'
export const tokenConta = {
  ler: () => localStorage.getItem(CHAVE_TOKEN),
  salvar: (t) => localStorage.setItem(CHAVE_TOKEN, t),
  apagar: () => localStorage.removeItem(CHAVE_TOKEN),
}

async function requisitar(caminho, { method = 'GET', body, signal, headers = {} } = {}) {
  const token = tokenConta.ler()
  const arquivo = body instanceof Blob // currículo: vai "cru", sem virar JSON
  let res
  try {
    res = await fetch(`${API_URL}/public${caminho}`, {
      method,
      signal,
      headers: {
        ...(body && !arquivo && { 'Content-Type': 'application/json' }),
        ...(arquivo && { 'Content-Type': body.type || 'application/octet-stream' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body ? (arquivo ? body : JSON.stringify(body)) : undefined,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0)
  }
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  return res
}

/** Chama a API pública (/api/public/...). Envia o token da conta, se houver. */
export async function api(caminho, opcoes) {
  const res = await requisitar(caminho, opcoes)
  return res.status === 204 ? null : res.json()
}

/** Baixa um arquivo (ex.: o próprio currículo) e abre a janela de download do navegador. */
export async function baixar(caminho, nomeArquivo) {
  const res = await requisitar(caminho)
  const url = URL.createObjectURL(await res.blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: nomeArquivo })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
