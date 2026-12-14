import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Pasta "backend/" — usada para resolver caminhos relativos
const raizBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// Sem DATABASE_URL, a API usa o PGlite (PostgreSQL embutido) guardado nesta pasta
const pgliteDir = process.env.PGLITE_DIR || 'data/pglite'

export const env = {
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
  isTest: process.env.NODE_ENV === 'test',
}
