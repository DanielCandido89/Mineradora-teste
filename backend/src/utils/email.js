import { env } from '../config/env.js'

/**
 * "Carteiro" da API: entrega e-mails.
 *
 * - Com BREVO_API_KEY e EMAIL_REMETENTE configurados: o e-mail é enviado de verdade
 *   pela API do Brevo (https://www.brevo.com), uma chamada HTTP, sem SMTP.
 * - Sem eles (modo de teste): o e-mail NÃO sai do computador, só aparece no terminal
 *   onde a API está rodando.
 */

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email'

// Nos testes automáticos (npm test) os e-mails ficam guardados aqui para conferência.
export const caixaDeTeste = []

export async function enviarEmail({ para, assunto, texto }) {
  if (env.isTest) {
    caixaDeTeste.push({ para, assunto, texto })
    return
  }

  if (env.brevoApiKey && env.emailRemetente) {
    await enviarPeloBrevo({ para, assunto, texto })
    return
  }

  const linha = '='.repeat(64)
  console.log(
    `\n${linha}\n E-MAIL (modo de teste: aparece aqui em vez de ser enviado)\n${linha}\n` +
      ` Para:    ${para}\n Assunto: ${assunto}\n\n${texto}\n${linha}\n`,
  )
}

async function enviarPeloBrevo({ para, assunto, texto }) {
  const resposta = await fetch(URL_BREVO, {
    method: 'POST',
    headers: {
      'api-key': env.brevoApiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: env.emailRemetenteNome, email: env.emailRemetente },
      to: [{ email: para }],
      subject: assunto,
      textContent: texto,
    }),
    signal: AbortSignal.timeout(10_000), // desiste se o Brevo não responder em 10 segundos
  })

  if (!resposta.ok) {
    // O Brevo explica o erro no corpo da resposta (ex.: chave errada, remetente não confirmado)
    const detalhe = await resposta.text()
    throw new Error(`Brevo recusou o e-mail (HTTP ${resposta.status}): ${detalhe}`)
  }

  // Registra o envio sem o conteúdo: o texto tem o link secreto de troca de senha
  console.log(`E-mail enviado pelo Brevo para ${para}: "${assunto}"`)
}
