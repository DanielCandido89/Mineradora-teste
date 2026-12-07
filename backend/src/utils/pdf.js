/** Envia um PDF guardado no banco como download (área do candidato e painel). */
export function enviarPdf(res, { nome_arquivo, dados }) {
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="curriculo.pdf"; filename*=UTF-8''${encodeURIComponent(nome_arquivo)}`,
    'Cache-Control': 'private, no-store',
  })
  res.send(Buffer.from(dados))
}

/**
 * Gera um PDF simples de uma página com linhas de texto (usado nos dados de exemplo).
 * Monta o arquivo "à mão": objetos numerados + tabela xref com a posição de cada um.
 */
export function pdfSimples(titulo, linhas) {
  // Texto em PDF usa ( ) e \ como especiais; acentos funcionam com WinAnsiEncoding (latin1)
  const esc = (t) => t.replace(/[\()]/g, (c) => `\${c}`)
  const conteudo = [
    'BT /F1 20 Tf 60 770 Td', `(${esc(titulo)}) Tj`,
    '/F1 11 Tf 0 -34 Td 16 TL',
    ...linhas.map((l) => `(${esc(l)}) '`),
    'ET',
  ].join('\n')

  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(conteudo, 'latin1')} >>\nstream\n${conteudo}\nendstream`,
  ]

  let pdf = '%PDF-1.4\n'
  const posicoes = objetos.map((obj, i) => {
    const pos = Buffer.byteLength(pdf, 'latin1')
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`
    return pos
  })
  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  pdf += posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}
