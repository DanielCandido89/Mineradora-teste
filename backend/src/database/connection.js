import fs from 'node:fs'
import { AsyncLocalStorage } from 'node:async_hooks'
import { env } from '../config/env.js'

/*
 * Conexão com o PostgreSQL.
 *
 * - Com DATABASE_URL (ex.: o banco do Railway): usa o driver "pg", com um pool de conexões.
 * - Sem DATABASE_URL: usa o PGlite, um PostgreSQL de verdade que roda dentro do próprio Node.
 *   Os dados ficam em backend/data/pglite (ou só na memória, nos testes). Não precisa instalar nada.
 *
 * O resto da API não sabe qual dos dois está em uso: só chama db.get / db.all / db.run.
 *
 * Nas consultas dá para usar "?" (na ordem) ou ":nome" (com um objeto). Este arquivo troca
 * pelos "$1, $2..." que o PostgreSQL entende e manda os valores separados do SQL.
 */

// Tipos que o PostgreSQL devolve como texto para não perder precisão. Aqui os números são
// pequenos o bastante para virarem number do JavaScript.
const BIGINT = 20 // COUNT(*), SUM de inteiros
const NUMERIC = 1700 // ROUND(...)

async function abrirPostgres() {
  const { default: pg } = await import('pg')
  pg.types.setTypeParser(BIGINT, (v) => Number(v))
  pg.types.setTypeParser(NUMERIC, (v) => Number(v))
  const pool = new pg.Pool({ connectionString: env.databaseUrl, max: 10 })
  return {
    nome: 'PostgreSQL (DATABASE_URL)',
    query: (texto, valores) => pool.query(texto, valores).then((r) => ({ rows: r.rows, changes: r.rowCount ?? 0 })),
    exec: (sql) => pool.query(sql),
    async transaction(fn) {
      const cliente = await pool.connect()
      const tx = {
        query: (texto, valores) => cliente.query(texto, valores).then((r) => ({ rows: r.rows, changes: r.rowCount ?? 0 })),
      }
      try {
        await cliente.query('BEGIN')
        const resultado = await fn(tx)
        await cliente.query('COMMIT')
        return resultado
      } catch (erro) {
        await cliente.query('ROLLBACK')
        throw erro
      } finally {
        cliente.release()
      }
    },
    close: () => pool.end(),
  }
}

async function abrirPglite() {
  const { PGlite } = await import('@electric-sql/pglite')
  const emMemoria = env.pgliteDir === ':memory:'
  if (!emMemoria) fs.mkdirSync(env.pgliteDir, { recursive: true })
  const banco = await PGlite.create(emMemoria ? undefined : env.pgliteDir, {
    parsers: { [BIGINT]: (v) => Number(v), [NUMERIC]: (v) => Number(v) },
  })
  const adaptar = (alvo) => (texto, valores) =>
    alvo.query(texto, valores).then((r) => ({ rows: r.rows, changes: r.affectedRows ?? 0 }))
  return {
    nome: emMemoria ? 'PGlite (em memória)' : `PGlite (${env.pgliteDir})`,
    query: adaptar(banco),
    exec: (sql) => banco.exec(sql),
    transaction: (fn) => banco.transaction((t) => fn({ query: adaptar(t) })),
    close: () => banco.close(),
  }
}

const driver = env.databaseUrl ? await abrirPostgres() : await abrirPglite()

// Dentro de transaction(), todas as consultas precisam ir pela MESMA conexão.
// O AsyncLocalStorage guarda essa conexão enquanto a função da transação roda,
// então o código das rotas continua chamando db.get / db.run normalmente.
const transacaoAtual = new AsyncLocalStorage()

/**
 * Troca "?" e ":nome" por $1, $2... Ignora o que estiver entre aspas e o "::" de conversão de tipo.
 * Exemplos:
 *   paraPostgres('SELECT * FROM t WHERE a = ? AND b = ?', [1, 2])
 *   paraPostgres('UPDATE t SET a = :a WHERE id = :id', [{ a: 1, id: 2 }])
 */
export function paraPostgres(sql, params) {
  const nomeado = params.length === 1 && params[0] !== null && typeof params[0] === 'object'
    && !Array.isArray(params[0]) && !Buffer.isBuffer(params[0]) && !(params[0] instanceof Date)
  const objeto = nomeado ? params[0] : null
  const valores = []
  const posicaoDoNome = {}
  let posicional = 0
  let texto = ''

  for (let i = 0; i < sql.length; i++) {
    const c = sql[i]
    if (c === "'" || c === '"') {
      // Copia o trecho entre aspas sem mexer ('' é uma aspa escapada)
      let fim = i + 1
      while (fim < sql.length && !(sql[fim] === c && sql[fim + 1] !== c)) fim += sql[fim] === c ? 2 : 1
      texto += sql.slice(i, fim + 1)
      i = fim
    } else if (c === ':' && sql[i + 1] === ':') {
      texto += '::'
      i++
    } else if (c === ':' && /[A-Za-z_]/.test(sql[i + 1] ?? '')) {
      const nome = /^[A-Za-z_]\w*/.exec(sql.slice(i + 1))[0]
      if (!objeto || !(nome in objeto)) throw new Error(`Parâmetro ":${nome}" sem valor na consulta`)
      posicaoDoNome[nome] ??= valores.push(objeto[nome] ?? null)
      texto += `$${posicaoDoNome[nome]}`
      i += nome.length
    } else if (c === '?' && !nomeado) {
      if (posicional >= params.length) throw new Error('Faltam valores para os "?" da consulta')
      valores.push(params[posicional++] ?? null)
      texto += `$${valores.length}`
    } else {
      texto += c
    }
  }
  return { texto, valores }
}

function executar(sql, params) {
  const { texto, valores } = paraPostgres(sql, params)
  const conexao = transacaoAtual.getStore() ?? driver
  return conexao.query(texto, valores)
}

/**
 * Acesso ao banco. Tudo é assíncrono: use sempre com await.
 *   await db.get('SELECT * FROM usuarios WHERE id = ?', id)   → uma linha (ou undefined)
 *   await db.all('SELECT * FROM vagas')                        → lista de linhas
 *   await db.run('DELETE FROM vagas WHERE id = ?', id)         → { changes, rows }
 * Para saber o id de um INSERT, termine o SQL com "RETURNING id" e use db.get.
 */
export const db = {
  nome: driver.nome,
  get: async (sql, ...params) => (await executar(sql, params)).rows[0],
  all: async (sql, ...params) => (await executar(sql, params)).rows,
  run: (sql, ...params) => executar(sql, params),
  /** Vários comandos SQL de uma vez, sem parâmetros (usado para criar as tabelas). */
  exec: (sql) => driver.exec(sql),
}

/** Executa várias operações de forma atômica: ou tudo funciona, ou nada é salvo. */
export function transaction(fn) {
  if (transacaoAtual.getStore()) return fn() // já está dentro de uma transação
  return driver.transaction((conexao) => transacaoAtual.run(conexao, fn))
}

const schemaSql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

/** Cria as tabelas (e funções auxiliares) que ainda não existem. */
export async function migrate() {
  await db.exec(schemaSql)
}

/** Apaga todas as tabelas (usado pelo script de reset). */
export async function dropAll() {
  const tabelas = ['atividades', 'redefinicoes_senha', 'candidaturas', 'curriculos', 'denuncias', 'contas', 'contatos', 'vagas', 'equipamentos', 'producao', 'lancamentos', 'funcionarios', 'unidades', 'usuarios']
  await db.exec(`DROP TABLE IF EXISTS ${tabelas.join(', ')} CASCADE;`)
}

/** Fecha a conexão (scripts e testes, para o processo poder terminar). */
export const fecharBanco = () => driver.close()

await migrate()
