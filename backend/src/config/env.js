import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Pasta "backend/" — usada para resolver caminhos relativos
const raizBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// Sem DATABASE_URL, a API usa o PGlite (PostgreSQL embutido) guardado nesta pasta
const pgliteDir = process.env.PGLITE_DIR || 'data/pglite'

// O Railway sempre define RAILWAY_ENVIRONMENT_NAME: é assim que a API sabe que está "no ar"
const emProducao = Boolean(process.env.RAILWAY_ENVIRONMENT_NAME) || process.env.NODE_ENV === 'production'

// No ar, o segredo do JWT TEM que vir do Railway. O valor padrão abaixo está no GitHub:
// com ele, qualquer pessoa conseguiria fabricar um token de administrador.
if (emProducao && !process.env.JWT_SECRET) {
  throw new Error('Configure a variável JWT_SECRET no Railway antes de colocar a API no ar.')
}

export const env = {
  emProducao,
  port: Number(process.env.PORT ?? 3333),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-apenas-para-estudo',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  // Endereço de um PostgreSQL de verdade (ex.: o do Railway). Vazio = usa o PGlite.
  databaseUrl: process.env.DATABASE_URL || null,
  pgliteDir: pgliteDir === ':memory:' ? pgliteDir : path.resolve(raizBackend, pgliteDir),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:5174').split(','),
  // Endereços usados para montar o link de "Esqueceu a senha?" que vai no e-mail
  siteUrl: (process.env.SITE_URL ?? 'http://localhost:5173').replace(/\/$/, ''),
  painelUrl: (process.env.PAINEL_URL ?? 'http://localhost:5174').replace(/\/$/, ''),
  // Envio de e-mails pelo Brevo. Sem a chave, o e-mail só aparece no terminal (modo de teste).
  brevoApiKey: process.env.BREVO_API_KEY || null,
  emailRemetente: process.env.EMAIL_REMETENTE || null,
  emailRemetenteNome: process.env.EMAIL_REMETENTE_NOME || 'Serra Alta Mineração',
  isTest: process.env.NODE_ENV === 'test',
}
