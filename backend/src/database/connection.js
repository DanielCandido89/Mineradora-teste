import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { env } from '../config/env.js'

// Garante que a pasta do arquivo .db exista
if (env.dbPath !== ':memory:') {
  fs.mkdirSync(path.dirname(env.dbPath), { recursive: true })
}

// SQLite embutido no próprio Node (sem dependência nativa para compilar)
export const db = new DatabaseSync(env.dbPath)
db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')

const schemaSql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

// Colunas criadas depois da primeira versão do banco. "CREATE TABLE IF NOT EXISTS" não
// altera tabelas que já existem, então bancos antigos recebem as colunas por ALTER TABLE.
const COLUNAS_NOVAS = [
  ['vagas', 'escolaridade', 'TEXT'],
  ['vagas', 'experiencia', 'TEXT'],
  ['vagas', 'quantidade', 'INTEGER NOT NULL DEFAULT 1'],
  ['denuncias', 'conta_id', 'INTEGER REFERENCES contas(id) ON DELETE SET NULL'],
]

/** Cria as tabelas que ainda não existem e acrescenta colunas que faltarem. */
export function migrate() {
  db.exec(schemaSql)
  for (const [tabela, coluna, definicao] of COLUNAS_NOVAS) {
    const existe = db.prepare(`SELECT 1 FROM pragma_table_info('${tabela}') WHERE name = ?`).get(coluna)
    if (!existe) db.exec(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao}`)
  }
}

/** Apaga todas as tabelas (usado pelo script de reset). */
export function dropAll() {
  const tabelas = ['redefinicoes_senha', 'candidaturas', 'curriculos', 'denuncias', 'contas', 'contatos', 'vagas', 'equipamentos', 'producao', 'lancamentos', 'funcionarios', 'unidades', 'usuarios']
  db.exec('PRAGMA foreign_keys = OFF;')
  for (const t of tabelas) db.exec(`DROP TABLE IF EXISTS ${t};`)
  db.exec('PRAGMA foreign_keys = ON;')
}

/** Executa várias operações de forma atômica: ou tudo funciona, ou nada é salvo. */
export function transaction(fn) {
  db.exec('BEGIN')
  try {
    const resultado = fn()
    db.exec('COMMIT')
    return resultado
  } catch (erro) {
    db.exec('ROLLBACK')
    throw erro
  }
}

migrate()
