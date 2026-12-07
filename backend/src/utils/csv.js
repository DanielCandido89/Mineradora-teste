/**
 * Converte uma lista de objetos em CSV no padrão do Excel brasileiro
 * (separador ";", vírgula decimal e BOM para acentos aparecerem certo).
 *
 * @param {object[]} linhas
 * @param {{ chave: string, titulo: string, formato?: (v: any, linha: object) => any }[]} colunas
 */
export function toCsv(linhas, colunas) {
  const escapar = (valor) => {
    if (valor === null || valor === undefined) return ''
    let texto = typeof valor === 'number' ? String(valor).replace('.', ',') : String(valor)
    if (/[";\n\r]/.test(texto)) texto = `"${texto.replace(/"/g, '""')}"`
    return texto
  }

  const cabecalho = colunas.map((c) => escapar(c.titulo)).join(';')
  const corpo = linhas.map((linha) =>
    colunas.map((c) => escapar(c.formato ? c.formato(linha[c.chave], linha) : linha[c.chave])).join(';'),
  )
  return '﻿' + [cabecalho, ...corpo].join('\r\n')
}

export function enviarCsv(res, nomeArquivo, conteudo) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${nomeArquivo}"`)
  res.send(conteudo)
}
