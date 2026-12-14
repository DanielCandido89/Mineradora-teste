import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middlewares/errorHandler.js'
import routes from './routes.js'

export const app = express()

// No Railway, os pedidos chegam por um proxy. "trust proxy" faz o Express ler o IP verdadeiro
// de quem pediu (cabeçalho X-Forwarded-For). Sem isso, o limite de tentativas de login
// contaria todo mundo como uma pessoa só.
if (env.emProducao) app.set('trust proxy', 1)

app.use(helmet()) // cabeçalhos de segurança
app.use(cors({ origin: env.corsOrigins }))
app.use(express.json({ limit: '100kb' }))
if (!env.isTest) app.use(morgan('dev')) // log das requisições no terminal

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)
