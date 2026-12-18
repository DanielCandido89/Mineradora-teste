import { Router } from 'express'
import { z } from 'zod'
import { STATUS_CANDIDATURA } from '@serra-alta/shared'
import { env } from '../../config/env.js'
import { db } from '../../database/connection.js'
import { validate } from '../../middlewares/validate.js'
import { registrarAtividade } from '../../utils/atividades.js'
import { enviarEmail } from '../../utils/email.js'
import { notFoundError } from '../../utils/httpError.js'
import { enviarPdf } from '../../utils/pdf.js'
import { idParams } from '../../utils/schemas.js'

// Candidaturas feitas na área do candidato do site (painel: RH e admin)
const router = Router()

const SELECT = `SELECT ca.id, ca.status, ca.mensagem, ca.criado_em, ca.atualizado_em,
    ca.vaga_id, v.titulo AS vaga_titulo, v.escolaridade AS vaga_escolaridade,
    c.id AS conta_id, c.nome, c.email, c.telefone, c.cidade, c.uf, c.escolaridade, c.formacao,
    c.area_interesse, c.linkedin, c.resumo,
    cv.nome_arquivo AS curriculo_nome, cv.tamanho AS curriculo_tamanho
  FROM candidaturas ca
  JOIN contas c ON c.id = ca.conta_id
  JOIN vagas v ON v.id = ca.vaga_id
  LEFT JOIN curriculos cv ON cv.conta_id = ca.conta_id`

const filtros = z.object({
  vaga_id: z.coerce.number().int().positive().optional(),
  status: z.enum(Object.keys(STATUS_CANDIDATURA)).optional(),
})

router.get('/', validate({ query: filtros }), async (req, res) => {
  const { vaga_id, status } = req.valid.query
  const where = []
  if (vaga_id) where.push('ca.vaga_id = :vaga_id')
  if (status) where.push('ca.status = :status')
  res.json(
    await db.all(
      `${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ca.criado_em DESC`,
      { ...(vaga_id && { vaga_id }), ...(status && { status }) },
    ),
  )
})

const mudarStatus = z.object({
  status: z.enum(Object.keys(STATUS_CANDIDATURA)),
  // O RH pode desmarcar o aviso (ex.: ao corrigir um status escolhido por engano)
  avisar: z.boolean().default(true),
})

router.patch('/:id', validate({ params: idParams, body: mudarStatus }), async (req, res) => {
  const { status, avisar } = req.valid.body
  const antes = await db.get('SELECT status FROM candidaturas WHERE id = ?', req.valid.params.id)
  if (!antes) throw notFoundError('Candidatura')

  await db.run(
    'UPDATE candidaturas SET status = ?, atualizado_em = agora_local() WHERE id = ?',
    status, req.valid.params.id,
  )
  const candidatura = await db.get(`${SELECT} WHERE ca.id = ?`, req.valid.params.id)

  // Só avisa quando o status muda de verdade (salvar de novo o mesmo status não manda e-mail)
  if (antes.status !== status) {
    const email = avisar ? emailDeStatus(candidatura) : null
    // Sem "await": o painel não espera o e-mail sair
    if (email) enviarEmail(email).catch((erro) => console.error('Falha ao avisar o candidato:', erro))

    await registrarAtividade(req, {
      modulo: 'candidaturas', acao: 'editou', itemId: candidatura.id,
      descricao:
        `Mudou a candidatura de ${candidatura.nome} (${candidatura.vaga_titulo}) de ` +
        `${STATUS_CANDIDATURA[antes.status]} para ${STATUS_CANDIDATURA[status]}` +
        (email ? '; candidato avisado por e-mail' : ''),
    })
  }

  res.json(candidatura)
})

/**
 * Monta o e-mail que avisa o candidato sobre o novo status.
 * Devolve null para "enviada" (é o status inicial: não há novidade para contar).
 */
function emailDeStatus({ nome, email, vaga_titulo: vaga, status }) {
  const primeiroNome = nome.split(' ')[0]
  const linkArea = `${env.siteUrl}/minha-area`

  const textos = {
    em_analise: {
      assunto: `Sua candidatura para ${vaga} está em análise`,
      corpo:
        `Nossa equipe de RH começou a analisar a sua candidatura para a vaga de ${vaga}.\n` +
        'Assim que houver novidade, você recebe outro e-mail.',
    },
    entrevista: {
      assunto: `Convite para entrevista: ${vaga}`,
      corpo:
        `Boa notícia! A sua candidatura para a vaga de ${vaga} avançou para a etapa de entrevista.\n` +
        'Nossa equipe de RH vai entrar em contato pelo telefone ou e-mail do seu cadastro para combinar dia e horário.\n' +
        'Confira se os seus dados estão atualizados na área do candidato.',
    },
    aprovada: {
      assunto: `Parabéns! Sua candidatura para ${vaga} foi aprovada`,
      corpo:
        `Parabéns! A sua candidatura para a vaga de ${vaga} foi aprovada no processo seletivo.\n` +
        'Nossa equipe de RH vai entrar em contato com os próximos passos da contratação.',
    },
    nao_selecionada: {
      assunto: `Retorno sobre a sua candidatura para ${vaga}`,
      corpo:
        `Agradecemos o seu interesse na vaga de ${vaga}. Desta vez, seguimos com outros candidatos.\n` +
        'Seu currículo continua na nossa base, e novas vagas aparecem sempre no site. Esperamos ver você de novo!',
    },
  }

  const texto = textos[status]
  if (!texto) return null

  return {
    para: email,
    assunto: `${texto.assunto} — Serra Alta Mineração`,
    texto:
      `Olá, ${primeiroNome}!\n\n${texto.corpo}\n\n` +
      `Acompanhe todas as suas candidaturas em:\n${linkArea}\n\n` +
      'Equipe de RH — Serra Alta Mineração',
  }
}

router.get('/:id/curriculo', validate({ params: idParams }), async (req, res) => {
  const cv = await db.get(
    'SELECT cv.nome_arquivo, cv.dados FROM candidaturas ca JOIN curriculos cv ON cv.conta_id = ca.conta_id WHERE ca.id = ?',
    req.valid.params.id,
  )
  if (!cv) throw notFoundError('Currículo')
  enviarPdf(res, cv)
})

export default router
