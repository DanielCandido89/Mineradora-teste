// Uso: npm run seed  →  apaga tudo e recria os dados de exemplo
import { db, dropAll, migrate } from './connection.js'
import { seed, SENHA_PADRAO, USUARIOS } from './seed.js'

console.log('Apagando tabelas...')
dropAll()
migrate()
console.log('Gerando dados de exemplo...')
seed()

const contar = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n
for (const t of ['unidades', 'funcionarios', 'lancamentos', 'producao', 'equipamentos', 'vagas', 'contatos', 'contas', 'candidaturas', 'denuncias']) {
  console.log(`  ${t.padEnd(14)} ${contar(t)}`)
}
console.log(`\nUsuários do painel (senha: ${SENHA_PADRAO}):`)
for (const u of USUARIOS) console.log(`  ${u.email.padEnd(28)} ${u.papel}`)
console.log(`
Área do candidato no site: candidato@exemplo.com (senha: ${SENHA_PADRAO})`)
