import { app } from './app.js'
import { env } from './config/env.js'
import { db } from './database/connection.js'
import { seedIfEmpty, SENHA_PADRAO } from './database/seed.js'

console.log(`Banco de dados: ${db.nome}`)
if (await seedIfEmpty()) {
  console.log(`Banco vazio: dados de exemplo criados. Login: admin@serraalta.com / ${SENHA_PADRAO}`)
}

app.listen(env.port, () => {
  console.log(`API da Serra Alta rodando em http://localhost:${env.port}/api`)
})
