import { app } from './app.js'
import { env } from './config/env.js'
import { seedIfEmpty, SENHA_PADRAO } from './database/seed.js'

if (seedIfEmpty()) {
  console.log(`Banco vazio: dados de exemplo criados. Login: admin@serraalta.com / ${SENHA_PADRAO}`)
}

app.listen(env.port, () => {
  console.log(`API da Serra Alta rodando em http://localhost:${env.port}/api`)
})
