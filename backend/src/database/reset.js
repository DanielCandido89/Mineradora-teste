// Uso: npm run seed  →  apaga tudo e recria os dados de exemplo
// Cuidado: com DATABASE_URL no .env, isso apaga o banco do Railway!
import { db, dropAll, fecharBanco, migrate } from './connection.js'
import { seed, SENHA_PADRAO, USUARIOS } from './seed.js'

console.log(`Banco: ${db.nome}`)
console.log('Apagando tabelas...')
await dropAll()
await migrate()
console.log('Gerando dados de exemplo...')
await seed()

for (const t of ['unidades', 'funcionarios', 'lancamentos', 'producao', 'equipamentos', 'vagas', 'contatos', 'contas', 'candidaturas', 'denuncias']) {
  const { n } = await db.get(`SELECT COUNT(*) AS n FROM ${t}`)
  console.log(`  ${t.padEnd(14)} ${n}`)
}
console.log(`\nUsuários do painel (senha: ${SENHA_PADRAO}):`)
for (const u of USUARIOS) console.log(`  ${u.email.padEnd(28)} ${u.papel}`)
console.log(`
Área do candidato no site: candidato@exemplo.com (senha: ${SENHA_PADRAO})`)

await fecharBanco()
