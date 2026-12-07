import { db } from '../database/connection.js'

/**
 * Cria funções básicas de CRUD para uma tabela.
 * As rotas continuam livres para escrever consultas próprias (com JOINs, filtros etc.).
 *
 * @param {string} tabela
 * @param {string[]} colunas colunas que podem ser gravadas
 */
export function createRepository(tabela, colunas) {
  const lista = colunas.join(', ')
  const marcadores = colunas.map((c) => `:${c}`).join(', ')
  const sets = colunas.map((c) => `${c} = :${c}`).join(', ')

  // Mantém só as colunas permitidas e troca undefined por null (o SQLite não aceita undefined)
  const separar = (dados) => Object.fromEntries(colunas.map((c) => [c, dados[c] ?? null]))

  return {
    findById(id) {
      return db.prepare(`SELECT * FROM ${tabela} WHERE id = ?`).get(id)
    },
    insert(dados) {
      const r = db.prepare(`INSERT INTO ${tabela} (${lista}) VALUES (${marcadores})`).run(separar(dados))
      return Number(r.lastInsertRowid)
    },
    update(id, dados) {
      return db.prepare(`UPDATE ${tabela} SET ${sets} WHERE id = :id`).run({ ...separar(dados), id }).changes
    },
    remove(id) {
      return db.prepare(`DELETE FROM ${tabela} WHERE id = ?`).run(id).changes
    },
  }
}
