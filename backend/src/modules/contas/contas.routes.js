import express, { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { CURRICULO_TAMANHO_MAX } from '@serra-alta/shared'
import { env } from '../../config/env.js'
import { db, transaction } from '../../database/connection.js'
import { assinarTokenConta, authenticateConta } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import { HttpError, notFoundError } from '../../utils/httpError.js'
import { enviarPdf } from '../../utils/pdf.js'
import { idParams } from '../../utils/schemas.js'
import { rotasDeRedefinicao } from '../senha/redefinicao.routes.js'
import {
  cadastroSchema, candidaturaSchema, excluirContaSchema, loginContaSchema, perfilSchema, trocarSenhaSchema,
} from './contas.schemas.js'

// Área do candidato no site: cadastro, login, perfil, currículo, candidaturas e histórico de denúncias.
const router = Router()

const limitar = (limit, minutos, erro) =>
  rateLimit({ windowMs: minutos * 60 * 1000, limit, skip: () => env.isTest, message: { erro } })

const CAMPOS_PERFIL = ['nome', 'telefone', 'cidade', 'uf', 'escolaridade', 'formacao', 'area_interesse', 'linkedin', 'resumo']

/** Dados da conta que podem ir para o navegador (nunca o hash da senha). */
async function contaPublica(id) {
  const c = await db.get(`SELECT id, email, criado_em, ${CAMPOS_PERFIL.join(', ')} FROM contas WHERE id = ?`, id)
  if (!c) throw new HttpError(401, 'Conta não encontrada. Entre novamente.')
  const curriculo = await db.get('SELECT nome_arquivo, tamanho, enviado_em FROM curriculos WHERE conta_id = ?', id)
  return { ...c, curriculo: curriculo ?? null }
}

// ---------- Cadastro e login (abertos) ----------

router.post(
  '/cadastro',
  limitar(10, 60, 'Muitos cadastros a partir desta rede. Tente mais tarde.'),
  validate({ body: cadastroSchema }),
  async (req, res) => {
    const { nome, email, senha } = req.valid.body
    if (await db.get('SELECT 1 FROM contas WHERE email = ?', email)) {
      throw new HttpError(409, 'Já existe uma conta com este e-mail. Tente entrar.', { email: ['E-mail já cadastrado'] })
    }
    const { id } = await db.get(
      'INSERT INTO contas (nome, email, senha_hash) VALUES (?, ?, ?) RETURNING id',
      nome, email, bcrypt.hashSync(senha, 10),
    )
    const conta = await contaPublica(id)
    res.status(201).json({ token: assinarTokenConta(conta), conta })
  },
)

router.post(
  '/login',
  limitar(10, 15, 'Muitas tentativas de login. Aguarde alguns minutos.'),
  validate({ body: loginContaSchema }),
  async (req, res) => {
    const { email, senha } = req.valid.body
    const conta = await db.get('SELECT id, senha_hash FROM contas WHERE email = ?', email)
    // Mesma mensagem para e-mail ou senha errados: não revela quem tem conta
    if (!conta || !bcrypt.compareSync(senha, conta.senha_hash)) throw new HttpError(401, 'E-mail ou senha incorretos')
    res.json({ token: assinarTokenConta(conta), conta: await contaPublica(conta.id) })
  },
)

// "Esqueceu a senha?" do site: POST /api/public/conta/esqueci-senha e /redefinir-senha
router.use(rotasDeRedefinicao('conta'))

// ---------- Daqui para baixo, só com login de conta do site ----------
router.use(authenticateConta)

router.get('/me', async (req, res) => res.json(await contaPublica(req.contaId)))

router.put('/me', validate({ body: perfilSchema }), async (req, res) => {
  const dados = req.valid.body
  await db.run(
    `UPDATE contas SET ${CAMPOS_PERFIL.map((c) => `${c} = :${c}`).join(', ')}, atualizado_em = agora_local()
     WHERE id = :id`,
    { ...Object.fromEntries(CAMPOS_PERFIL.map((c) => [c, dados[c] ?? null])), id: req.contaId },
  )
  res.json(await contaPublica(req.contaId))
})

router.put('/me/senha', validate({ body: trocarSenhaSchema }), async (req, res) => {
  const { senha_hash } = await db.get('SELECT senha_hash FROM contas WHERE id = ?', req.contaId)
  if (!bcrypt.compareSync(req.valid.body.atual, senha_hash)) {
    throw new HttpError(400, 'Senha atual incorreta', { atual: ['Senha atual incorreta'] })
  }
  await db.run('UPDATE contas SET senha_hash = ? WHERE id = ?', bcrypt.hashSync(req.valid.body.nova, 10), req.contaId)
  res.json({ mensagem: 'Senha alterada' })
})

// Exclusão da conta (direito previsto na LGPD): apaga perfil, currículo e candidaturas.
// Denúncias continuam no canal (são registros de apuração), só perdem o vínculo com a conta.
router.delete('/me', validate({ body: excluirContaSchema }), async (req, res) => {
  const { senha_hash } = await db.get('SELECT senha_hash FROM contas WHERE id = ?', req.contaId)
  if (!bcrypt.compareSync(req.valid.body.senha, senha_hash)) {
    throw new HttpError(400, 'Senha incorreta', { senha: ['Senha incorreta'] })
  }
  await db.run('DELETE FROM contas WHERE id = ?', req.contaId)
  res.status(204).end()
})

// ---------- Currículo (PDF) ----------

// O navegador envia o arquivo "cru" (Content-Type: application/pdf), sem formulário multipart.
const lerPdf = express.raw({ type: 'application/pdf', limit: CURRICULO_TAMANHO_MAX })

/** Remove caminhos e caracteres estranhos do nome do arquivo. */
function limparNomeArquivo(bruto) {
  let nome = 'curriculo.pdf'
  try {
    nome = decodeURIComponent(bruto ?? '') || nome
  } catch {
    /* nome mal codificado: usa o padrão */
  }
  nome = nome.split(/[\\/]/).pop().replace(/[^\p{L}\p{N} ._()-]/gu, '').trim().slice(0, 100)
  return /\.pdf$/i.test(nome) ? nome : `${nome || 'curriculo'}.pdf`
}

router.put('/me/curriculo', lerPdf, async (req, res) => {
  const arquivo = req.body
  if (!Buffer.isBuffer(arquivo) || arquivo.length === 0) {
    throw new HttpError(400, 'Envie o currículo em PDF')
  }
  // Confere a "assinatura" do arquivo: todo PDF começa com %PDF-. Não basta confiar na extensão.
  if (arquivo.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new HttpError(400, 'O arquivo não é um PDF válido')
  }
  const nome = limparNomeArquivo(req.get('x-nome-arquivo'))
  await db.run(
    `INSERT INTO curriculos (conta_id, nome_arquivo, tamanho, dados) VALUES (?, ?, ?, ?)
     ON CONFLICT (conta_id) DO UPDATE SET nome_arquivo = excluded.nome_arquivo, tamanho = excluded.tamanho,
       dados = excluded.dados, enviado_em = agora_local()`,
    req.contaId, nome, arquivo.length, arquivo,
  )
  res.json(await contaPublica(req.contaId))
})

router.get('/me/curriculo', async (req, res) => {
  const c = await db.get('SELECT nome_arquivo, dados FROM curriculos WHERE conta_id = ?', req.contaId)
  if (!c) throw notFoundError('Currículo')
  enviarPdf(res, c)
})

router.delete('/me/curriculo', async (req, res) => {
  await db.run('DELETE FROM curriculos WHERE conta_id = ?', req.contaId)
  res.json(await contaPublica(req.contaId))
})

// ---------- Candidaturas ----------

const SELECT_CANDIDATURA = `SELECT ca.id, ca.vaga_id, ca.status, ca.mensagem, ca.criado_em, ca.atualizado_em,
    v.titulo, v.setor, v.tipo_contrato, v.ativa, u.cidade, u.uf
  FROM candidaturas ca
  JOIN vagas v ON v.id = ca.vaga_id
  LEFT JOIN unidades u ON u.id = v.unidade_id`

router.get('/me/candidaturas', async (req, res) => {
  res.json(await db.all(`${SELECT_CANDIDATURA} WHERE ca.conta_id = ? ORDER BY ca.criado_em DESC`, req.contaId))
})

router.post('/me/candidaturas', validate({ body: candidaturaSchema }), async (req, res) => {
  const { vaga_id, mensagem } = req.valid.body
  const vaga = await db.get('SELECT ativa FROM vagas WHERE id = ?', vaga_id)
  if (!vaga || !vaga.ativa) throw new HttpError(404, 'Esta vaga não está mais aberta')
  if (!(await db.get('SELECT 1 FROM curriculos WHERE conta_id = ?', req.contaId))) {
    throw new HttpError(400, 'Envie seu currículo em PDF antes de se candidatar')
  }
  if (await db.get('SELECT 1 FROM candidaturas WHERE conta_id = ? AND vaga_id = ?', req.contaId, vaga_id)) {
    throw new HttpError(409, 'Você já se candidatou a esta vaga')
  }
  const { id } = await db.get(
    'INSERT INTO candidaturas (conta_id, vaga_id, mensagem) VALUES (?, ?, ?) RETURNING id',
    req.contaId, vaga_id, mensagem,
  )
  res.status(201).json(await db.get(`${SELECT_CANDIDATURA} WHERE ca.id = ?`, id))
})

// Desistir: só enquanto o RH ainda não chamou para entrevista
router.delete('/me/candidaturas/:id', validate({ params: idParams }), async (req, res) => {
  await transaction(async () => {
    // FOR UPDATE: trava a linha até o fim da transação, para o RH não mudar o status no meio
    const ca = await db.get(
      'SELECT status FROM candidaturas WHERE id = ? AND conta_id = ? FOR UPDATE', req.valid.params.id, req.contaId,
    )
    if (!ca) throw notFoundError('Candidatura')
    if (!['enviada', 'em_analise'].includes(ca.status)) {
      throw new HttpError(400, 'Esta candidatura já avançou no processo e não pode mais ser retirada')
    }
    await db.run('DELETE FROM candidaturas WHERE id = ?', req.valid.params.id)
  })
  res.status(204).end()
})

// ---------- Histórico no canal de denúncias ----------
// Só aparecem denúncias IDENTIFICADAS feitas com login. As anônimas não têm vínculo com a conta.
router.get('/me/denuncias', async (req, res) => {
  res.json(
    await db.all(
      `SELECT d.protocolo, d.categoria, d.data_ocorrido, d.descricao, d.status, d.resposta, d.criado_em, d.atualizado_em,
         u.nome AS unidade_nome
       FROM denuncias d LEFT JOIN unidades u ON u.id = d.unidade_id
       WHERE d.conta_id = ? ORDER BY d.criado_em DESC`,
      req.contaId,
    ),
  )
})

export default router
