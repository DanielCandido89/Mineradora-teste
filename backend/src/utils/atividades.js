import { db } from '../database/connection.js'

/**
 * Grava uma linha no histórico de atividades (auditoria do painel).
 *
 *   await registrarAtividade(req, { modulo: 'equipamentos', acao: 'excluiu', descricao: 'Excluiu o equipamento ESC-01', itemId: 5 })
 *
 * Quem fez: vem de req.user (rotas com login). No login e na troca de senha por link ainda
 * não há req.user, então a rota passa "usuario: { id, nome }".
 *
 * Nunca derruba a ação principal: se gravar o histórico falhar, só aparece um aviso no log.
 */
export async function registrarAtividade(req, { modulo, acao, descricao, itemId = null, usuario }) {
  const quem = usuario ?? (req.user && { id: req.user.sub, nome: req.user.nome })
  if (!quem) return
  try {
    await db.run(
      'INSERT INTO atividades (usuario_id, usuario_nome, modulo, acao, descricao, item_id) VALUES (?, ?, ?, ?, ?, ?)',
      quem.id, quem.nome, modulo, acao, descricao, itemId,
    )
  } catch (erro) {
    console.error('Falha ao gravar o histórico de atividades:', erro)
  }
}

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
/** 1234.5 -> "R$ 1.234,50" (usado nas descrições do histórico) */
export const brl = (v) => brlFmt.format(v)

/** '2026-12-04' -> '04/12/2026' */
export const dataBR = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')
