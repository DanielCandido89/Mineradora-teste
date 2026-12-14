// Uso: npm run trocar-senhas
// Troca a senha de demonstração (serra123) por uma senha aleatória, em cada usuário do painel
// e em cada conta do site que ainda usa essa senha. Mostra as senhas novas no terminal (uma vez só!).
// Com DATABASE_URL no .env, mexe no banco do Railway.
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { db, fecharBanco } from './connection.js'
import { SENHA_PADRAO } from './seed.js'

console.log(`Banco: ${db.nome}\n`)

const novas = []
for (const tabela of ['usuarios', 'contas']) {
  const linhas = await db.all(`SELECT id, email, senha_hash FROM ${tabela} ORDER BY id`)
  for (const { id, email, senha_hash } of linhas) {
    if (!bcrypt.compareSync(SENHA_PADRAO, senha_hash)) continue // já foi trocada: não mexe
    const letras = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sem l, 1, O, 0 (parecidos)
    const senha = Array.from(crypto.randomBytes(12), (b) => letras[b % letras.length]).join('')
    await db.run(`UPDATE ${tabela} SET senha_hash = ? WHERE id = ?`, bcrypt.hashSync(senha, 10), id)
    novas.push({ onde: tabela === 'usuarios' ? 'painel' : 'site', email, senha })
  }
}

if (novas.length === 0) {
  console.log(`Nenhum usuário usa mais a senha "${SENHA_PADRAO}". Nada foi alterado.`)
} else {
  console.log('Senhas novas (guarde agora: elas não aparecem de novo):\n')
  for (const n of novas) console.log(`  ${n.onde.padEnd(7)} ${n.email.padEnd(30)} ${n.senha}`)
}

await fecharBanco()
