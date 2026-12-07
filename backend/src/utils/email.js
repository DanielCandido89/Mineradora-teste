import { env } from '../config/env.js'

/**
 * "Carteiro" da API: entrega e-mails.
 *
 * Por enquanto (modo de teste), o e-mail NÃO sai do computador: ele é mostrado no
 * terminal onde a API está rodando. No deploy, este é o único arquivo que muda para
 * enviar de verdade por um serviço de e-mail (ex.: Brevo).
 */

// Nos testes automáticos (npm test) os e-mails ficam guardados aqui para conferência.
export const caixaDeTeste = []

export async function enviarEmail({ para, assunto, texto }) {
  if (env.isTest) {
    caixaDeTeste.push({ para, assunto, texto })
    return
  }

  const linha = '='.repeat(64)
  console.log(
    `\n${linha}\n E-MAIL (modo de teste: aparece aqui em vez de ser enviado)\n${linha}\n` +
      ` Para:    ${para}\n Assunto: ${assunto}\n\n${texto}\n${linha}\n`,
  )
}
