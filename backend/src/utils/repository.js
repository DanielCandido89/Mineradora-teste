import { db } from '../database/connection.js'

/**
 * Cria funções básicas de CRUD para uma tabela. Todas são assíncronas (use com await).
 * As rotas continuam livres para escrever consultas próprias (com JOINs, filtros etc.).
 *
 * @param {string} tabela
 * @param {string[]} colunas colunas que podem ser gravadas
 */
export function createRepository(tabela, colunas) {
  const lista = colunas.join(', ')
  const marcadores = colunas.map((c) => `:${c}`).join(', ')
  const sets = colunas.map((c) => `${c} = :${c}`).join(', ')

  // Mantém só as colunas permitidas e troca undefined por null
  const separar = (dados) => Object.fromEntries(colunas.map((c) => [c, dados[c] ?? null]))

  return {
    findById(id) {
      return db.get(`SELECT * FROM ${tabela} WHERE id = ?`, id)
    },
    /** Insere e devolve o id criado. */
    async insert(dados) {
      const { id } = await db.get(`INSERT INTO ${tabela} (${lista}) VALUES (${marcadores}) RETURNING id`, separar(dados))
      return id
    },
    /** Atualiza e devolve quantas linhas mudaram (0 = não existe). */
    async update(id, dados) {
      return (await db.run(`UPDATE ${tabela} SET ${sets} WHERE id = :id`, { ...separar(dados), id })).changes
    },
    /** Apaga e devolve quantas linhas saíram (0 = não existia). */
    async remove(id) {
      return (await db.run(`DELETE FROM ${tabela} WHERE id = ?`, id)).changes
    },
  }
}
