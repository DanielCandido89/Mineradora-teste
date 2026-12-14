import { randomInt } from 'node:crypto'
import { db } from '../../database/connection.js'

// Sem letras/números parecidos (0/O, 1/I/L) para o protocolo ser fácil de ditar e anotar
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/**
 * Gera um protocolo como "SA-7KQ2-M9XH".
 * Usa crypto.randomInt (aleatoriedade criptográfica): não dá para adivinhar
 * o protocolo de outra pessoa a partir do seu.
 */
export async function gerarProtocolo() {
  const bloco = () => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('')
  let protocolo
  do {
    protocolo = `SA-${bloco()}-${bloco()}`
  } while (await db.get('SELECT 1 FROM denuncias WHERE protocolo = ?', protocolo))
  return protocolo
}

/** Registra a denúncia. Se for anônima, descarta qualquer dado pessoal enviado. */
export async function registrarDenuncia(dados, contaId = null) {
  const protocolo = await gerarProtocolo()
  const identificada = !dados.anonimo
  await db.run(
    `INSERT INTO denuncias (protocolo, categoria, unidade_id, data_ocorrido, descricao, anonimo, nome, email, telefone, conta_id)
     VALUES (:protocolo, :categoria, :unidade_id, :data_ocorrido, :descricao, :anonimo, :nome, :email, :telefone, :conta_id)`,
  {
    protocolo,
    categoria: dados.categoria,
    unidade_id: dados.unidade_id ?? null,
    data_ocorrido: dados.data_ocorrido ?? null,
    descricao: dados.descricao,
    anonimo: identificada ? 0 : 1,
    nome: identificada ? dados.nome : null,
    email: identificada ? dados.email : null,
    telefone: identificada ? (dados.telefone ?? null) : null,
    conta_id: identificada ? contaId : null,
  })
  return protocolo
}
