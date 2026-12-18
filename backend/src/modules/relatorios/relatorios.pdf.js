import PDFDocument from 'pdfkit'
import { EMPRESA, MINERIOS } from '@serra-alta/shared'

/*
 * Desenha o relatório mensal em PDF com o pdfkit.
 * O pdfkit funciona como uma caneta: você diz a posição (x, y), a fonte e a cor, e ele escreve.
 * Folha A4 = 595 x 842 pontos. Margem de 50 dos lados: sobram 495 de largura útil.
 *
 * Atenção: as fontes padrão do PDF (Helvetica) não têm todos os símbolos. Acentos funcionam,
 * mas setas e outros símbolos especiais não: use só texto comum.
 */

const MARGEM = 50
const LARGURA = 595 - MARGEM * 2
const FIM_DA_PAGINA = 842 - 60 // deixa espaço para o rodapé
const ALTURA_LINHA = 18
const ALTURA_GRAFICO = 180
/** Altura de uma tabela com n linhas. Tabelas grandes (mais de 12 linhas) podem ser divididas entre páginas. */
const alturaTabela = (n) => (Math.min(n, 12) + 1) * ALTURA_LINHA + 4

const COR = {
  marca: '#d98a2b',
  marcaEscura: '#8a5313',
  marcaClara: '#fdf6ec',
  texto: '#1c1917',
  suave: '#78716c',
  linha: '#e7e5e4',
  fundo: '#f5f5f4',
  receita: '#257de0',
  despesa: '#f47230',
  bom: '#047857',
  ruim: '#b91c1c',
}

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const compactoFmt = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const pctFmt = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const brlCurtoFmt = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 2 })
const brl = (v) => brlFmt.format(v ?? 0)
/** Para os cartões, onde o valor inteiro não cabe: "R$ 265,34 mi" */
const brlCurto = (v) => `${v < 0 ? '-' : ''}R$ ${brlCurtoFmt.format(Math.abs(v ?? 0))}`
const toneladas = (v) => `${numFmt.format(v ?? 0)} t`
const pct = (v) => (v === null || v === undefined ? '-' : pctFmt.format(v))
/** Variação com sinal: "+12,5%" / "-3%" / "-" (sem mês anterior). Abaixo de 0,05% conta como estável (evita "-0%"). */
const variacaoCurta = (v) => {
  if (v === null || v === undefined) return '-'
  if (Math.abs(v) < 0.0005) return '0%'
  return `${v > 0 ? '+' : ''}${pctFmt.format(v)}`
}
const variacaoTexto = (v) => {
  if (v === null || v === undefined) return 'sem mês anterior para comparar'
  if (Math.abs(v) < 0.0005) return 'estável sobre o mês anterior'
  return `${variacaoCurta(v)} sobre o mês anterior`
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** '2026-11' -> 'novembro de 2026' */
export const mesPorExtenso = (mes) => `${MESES[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`
/** '2026-11' -> 'nov/26' */
const mesCurto = (mes) => `${MESES[Number(mes.slice(5)) - 1].slice(0, 3)}/${mes.slice(2, 4)}`

/** Gera o PDF e devolve um Buffer (o arquivo inteiro na memória). */
export function gerarPdf(dados, { emitidoPor, emitidoEm }) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGEM,
    bufferPages: true, // guarda as páginas para escrever o rodapé "página X de Y" no final
    info: { Title: `Relatório mensal - ${mesPorExtenso(dados.mes)}`, Author: EMPRESA.nome },
  })
  const partes = []
  doc.on('data', (p) => partes.push(p))
  const pronto = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(partes))))

  const d = desenhista(doc)
  d.cabecalho(dados, { emitidoPor, emitidoEm })
  if (dados.financeiro) secaoFinanceiro(d, dados.financeiro)
  if (dados.producao) secaoProducao(d, dados.producao)
  d.rodapes(dados.mes)

  doc.end()
  return pronto
}

function secaoFinanceiro(d, f) {
  d.secao('Financeiro')
  d.cartoes([
    { rotulo: 'Receitas', valor: brlCurto(f.atual.receitas), detalhe: variacaoTexto(f.atual.variacaoReceitas) },
    { rotulo: 'Despesas', valor: brlCurto(f.atual.despesas), detalhe: variacaoTexto(f.atual.variacaoDespesas) },
    { rotulo: 'Resultado', valor: brlCurto(f.atual.resultado), cor: f.atual.resultado >= 0 ? COR.bom : COR.ruim, detalhe: `mês anterior: ${brlCurto(f.anterior.resultado)}` },
    { rotulo: 'Margem', valor: pct(f.atual.margem), detalhe: `${f.atual.lancamentos} lançamento(s) no mês` },
  ])

  d.subtitulo('Receitas e despesas nos últimos 6 meses', ALTURA_GRAFICO)
  d.graficoBarras({
    meses: f.serie.map((m) => m.mes),
    series: [
      { nome: 'Receitas', cor: COR.receita, valores: f.serie.map((m) => m.receitas) },
      { nome: 'Despesas', cor: COR.despesa, valores: f.serie.map((m) => m.despesas) },
    ],
    formato: (v) => `R$ ${compactoFmt.format(v)}`,
  })

  d.subtitulo('Resultado por unidade', alturaTabela(f.porUnidade.length + 1))
  d.tabela(
    [
      { titulo: 'Unidade', chave: 'unidade', largura: 195 },
      { titulo: 'Receitas', chave: 'receitas', largura: 100, alinhar: 'right', formato: brl },
      { titulo: 'Despesas', chave: 'despesas', largura: 100, alinhar: 'right', formato: brl },
      { titulo: 'Resultado', chave: 'resultado', largura: 100, alinhar: 'right', formato: brl },
    ],
    f.porUnidade,
    { total: { unidade: 'Total', receitas: f.atual.receitas, despesas: f.atual.despesas, resultado: f.atual.resultado } },
  )

  const comParticipacao = (lista, total) => lista.map((c) => ({ ...c, parte: total ? c.valor / total : 0 }))
  const colunasCategoria = [
    { titulo: 'Categoria', chave: 'categoria', largura: 255 },
    { titulo: 'Lançamentos', chave: 'qtd', largura: 80, alinhar: 'right' },
    { titulo: 'Valor', chave: 'valor', largura: 100, alinhar: 'right', formato: brl },
    { titulo: '% do total', chave: 'parte', largura: 60, alinhar: 'right', formato: pct },
  ]
  d.subtitulo('Receitas por categoria', alturaTabela(f.receitasPorCategoria.length))
  d.tabela(colunasCategoria, comParticipacao(f.receitasPorCategoria, f.atual.receitas))
  d.subtitulo('Despesas por categoria', alturaTabela(f.despesasPorCategoria.length))
  d.tabela(colunasCategoria, comParticipacao(f.despesasPorCategoria, f.atual.despesas))

  d.subtitulo('Cinco maiores despesas do mês', alturaTabela(f.maioresDespesas.length))
  d.tabela(
    [
      { titulo: 'Data', chave: 'data', largura: 60, formato: (v) => v.slice(8, 10) + '/' + v.slice(5, 7) },
      { titulo: 'Descrição', chave: 'descricao', largura: 185 },
      { titulo: 'Unidade', chave: 'unidade', largura: 150 },
      { titulo: 'Valor', chave: 'valor', largura: 100, alinhar: 'right', formato: brl },
    ],
    f.maioresDespesas,
  )
}

function secaoProducao(d, p) {
  d.secao('Produção')
  const ativas = p.porUnidade.filter((u) => u.toneladas > 0).length
  d.cartoes([
    { rotulo: 'Produção total', valor: toneladas(p.atual.toneladas), detalhe: variacaoTexto(p.atual.variacao) },
    { rotulo: 'Unidades ativas', valor: `${ativas} de ${p.porUnidade.length}`, detalhe: 'com produção no mês' },
    { rotulo: 'Equip. operando', valor: `${p.equipamentos.operando} de ${p.equipamentos.total}`, detalhe: 'situação na emissão' },
    { rotulo: 'Manutenções', valor: String(p.equipamentos.manutencoes_no_mes), detalhe: `no mês; ${p.equipamentos.atrasadas} atrasada(s) hoje` },
  ])

  d.subtitulo('Produção total nos últimos 6 meses (toneladas)', ALTURA_GRAFICO)
  d.graficoBarras({
    meses: p.serie.map((m) => m.mes),
    series: [{ nome: 'Toneladas', cor: COR.marca, valores: p.serie.map((m) => m.total) }],
    formato: (v) => numFmt.format(v),
  })

  d.subtitulo('Produção por unidade', alturaTabela(p.porUnidade.length + 1))
  d.tabela(
    [
      { titulo: 'Unidade', chave: 'unidade', largura: 150 },
      { titulo: 'Minério', chave: 'minerio', largura: 95, formato: (v) => MINERIOS[v]?.nome ?? v },
      { titulo: 'Toneladas', chave: 'toneladas', largura: 75, alinhar: 'right', formato: toneladas },
      {
        titulo: 'Teor médio', chave: 'teor', largura: 60, alinhar: 'right',
        formato: (v, l) => (v === null ? '-' : `${String(v).replace('.', ',')} ${MINERIOS[l.minerio]?.unidadeTeor ?? ''}`),
      },
      { titulo: 'Dias', chave: 'dias', largura: 40, alinhar: 'right' },
      { titulo: 'Variação', chave: 'variacao', largura: 75, alinhar: 'right', formato: variacaoCurta },
    ],
    p.porUnidade,
    { total: { unidade: 'Total', minerio: '', toneladas: p.atual.toneladas, teor: null, dias: '', variacao: p.atual.variacao } },
  )

  d.subtitulo('Equipamentos (situação na data de emissão)', alturaTabela(1) + 20)
  d.tabela(
    [
      { titulo: 'Operando', chave: 'operando', largura: 99, alinhar: 'center' },
      { titulo: 'Em manutenção', chave: 'manutencao', largura: 99, alinhar: 'center' },
      { titulo: 'Parados', chave: 'parado', largura: 99, alinhar: 'center' },
      { titulo: 'Revisão atrasada', chave: 'atrasadas', largura: 99, alinhar: 'center' },
      { titulo: 'Total', chave: 'total', largura: 99, alinhar: 'center' },
    ],
    [p.equipamentos],
  )
  d.nota('O sistema guarda só a situação atual de cada equipamento, por isso esta tabela mostra o dia da emissão, e não o fim do mês.')
}

/** Funções de desenho que lembram a posição atual (doc.y) e trocam de página quando falta espaço. */
function desenhista(doc) {
  const garantirEspaco = (altura) => {
    if (doc.y + altura > FIM_DA_PAGINA) doc.addPage()
  }

  return {
    cabecalho(dados, { emitidoPor, emitidoEm }) {
      doc.rect(0, 0, 595, 110).fill(COR.marcaClara)
      doc.rect(0, 0, 8, 110).fill(COR.marca)
      doc.font('Helvetica-Bold').fontSize(11).fillColor(COR.marcaEscura).text(EMPRESA.nome.toUpperCase(), MARGEM, 32, { characterSpacing: 1 })
      doc.font('Helvetica-Bold').fontSize(22).fillColor(COR.texto)
        .text(`Relatório mensal - ${mesPorExtenso(dados.mes)}`, MARGEM, 50)
      const parcial = dados.parcial ? ' · MÊS EM ANDAMENTO: números parciais' : ''
      doc.font('Helvetica').fontSize(9).fillColor(COR.suave)
        .text(`Emitido em ${emitidoEm} por ${emitidoPor}${parcial}`, MARGEM, 80)
      doc.y = 135
    },

    secao(titulo) {
      garantirEspaco(160)
      doc.y += 20
      doc.font('Helvetica-Bold').fontSize(16).fillColor(COR.texto).text(titulo, MARGEM, doc.y)
      const y = doc.y + 4
      doc.moveTo(MARGEM, y).lineTo(MARGEM + LARGURA, y).lineWidth(2).strokeColor(COR.marca).stroke()
      doc.y = y + 14
    },

    /** reserva: espaço que o que vem logo abaixo precisa (o título nunca fica sozinho no fim da página) */
    subtitulo(texto, reserva = 60) {
      garantirEspaco(reserva + 25)
      doc.moveDown(0.6)
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COR.texto).text(texto, MARGEM, doc.y)
      doc.y += 6
    },

    /** Quatro caixinhas lado a lado com um número em destaque cada */
    cartoes(itens) {
      garantirEspaco(75)
      const espaco = 10
      const largura = (LARGURA - espaco * (itens.length - 1)) / itens.length
      const y = doc.y
      itens.forEach((item, i) => {
        const x = MARGEM + i * (largura + espaco)
        doc.roundedRect(x, y, largura, 64, 6).lineWidth(1).strokeColor(COR.linha).stroke()
        const util = largura - 20
        doc.font('Helvetica').fontSize(8).fillColor(COR.suave)
          .text(item.rotulo.toUpperCase(), x + 10, y + 10, { width: util, height: 10, ellipsis: true })
        // Diminui a fonte até o valor caber numa linha só
        doc.font('Helvetica-Bold')
        let tamanho = 14
        while (tamanho > 8 && doc.fontSize(tamanho).widthOfString(item.valor) > util) tamanho -= 0.5
        doc.fillColor(item.cor ?? COR.texto).text(item.valor, x + 10, y + 24, { width: util, lineBreak: false })
        doc.font('Helvetica').fontSize(7).fillColor(COR.suave)
          .text(item.detalhe ?? '', x + 10, y + 44, { width: util, height: 16, ellipsis: true })
      })
      doc.y = y + 64 + 6
    },

    /**
     * Tabela simples. colunas: [{ titulo, chave, largura, alinhar?, formato?(valor, linha) }]
     * Troca de página no meio se precisar, repetindo o cabeçalho.
     */
    tabela(colunas, linhas, { total } = {}) {
      const ALTURA = ALTURA_LINHA
      const celula = (coluna, linha) => {
        const v = linha[coluna.chave]
        return String(coluna.formato && v !== '' ? coluna.formato(v, linha) : (v ?? ''))
      }
      const desenharLinha = (valores, { negrito = false, fundo = null, cor = COR.texto, tamanho = 8.5 } = {}) => {
        const y = doc.y
        if (fundo) doc.rect(MARGEM, y, LARGURA, ALTURA).fill(fundo)
        let x = MARGEM
        colunas.forEach((c, i) => {
          doc.font(negrito ? 'Helvetica-Bold' : 'Helvetica').fontSize(tamanho).fillColor(cor)
            // height + ellipsis: texto comprido termina em "..." em vez de quebrar a linha
            .text(valores[i], x + 5, y + 5, { width: c.largura - 10, height: 10, align: c.alinhar ?? 'left', ellipsis: true })
          x += c.largura
        })
        doc.y = y + ALTURA
      }
      const desenharCabecalho = () =>
        desenharLinha(colunas.map((c) => c.titulo.toUpperCase()), { negrito: true, fundo: COR.fundo, cor: COR.suave, tamanho: 7 })

      garantirEspaco(ALTURA * 3)
      desenharCabecalho()
      if (!linhas.length) {
        doc.font('Helvetica-Oblique').fontSize(8.5).fillColor(COR.suave).text('Nenhum registro no mês.', MARGEM + 5, doc.y + 5)
        doc.y += 8
        return
      }
      linhas.forEach((linha) => {
        if (doc.y + ALTURA > FIM_DA_PAGINA) {
          doc.addPage()
          desenharCabecalho()
        }
        desenharLinha(colunas.map((c) => celula(c, linha)))
        doc.moveTo(MARGEM, doc.y).lineTo(MARGEM + LARGURA, doc.y).lineWidth(0.5).strokeColor(COR.linha).stroke()
      })
      if (total) desenharLinha(colunas.map((c) => celula(c, total)), { negrito: true })
    },

    /** Barras verticais por mês (uma barra por série, lado a lado), com o valor em cima */
    graficoBarras({ meses, series, formato }) {
      const ALTURA = 130
      garantirEspaco(ALTURA + 45)
      const topo = doc.y + 8
      const base = topo + ALTURA
      const maior = Math.max(1, ...series.flatMap((s) => s.valores))
      const larguraGrupo = LARGURA / meses.length
      const larguraBarra = Math.min(28, (larguraGrupo - 16) / series.length)

      doc.moveTo(MARGEM, base).lineTo(MARGEM + LARGURA, base).lineWidth(1).strokeColor(COR.linha).stroke()
      meses.forEach((mes, i) => {
        const inicioGrupo = MARGEM + i * larguraGrupo + (larguraGrupo - larguraBarra * series.length) / 2
        series.forEach((s, j) => {
          const valor = s.valores[i]
          const altura = (valor / maior) * (ALTURA - 14)
          const x = inicioGrupo + j * larguraBarra
          if (altura > 0) doc.rect(x + 1, base - altura, larguraBarra - 2, altura).fill(s.cor)
          doc.font('Helvetica').fontSize(5.5).fillColor(COR.suave)
            .text(formato(valor), x - 12, base - altura - 9, { width: larguraBarra + 24, align: 'center', lineBreak: false })
        })
        // O último mês (o do relatório) fica em negrito
        doc.font(i === meses.length - 1 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8).fillColor(COR.texto)
          .text(mesCurto(mes), MARGEM + i * larguraGrupo, base + 5, { width: larguraGrupo, align: 'center' })
      })

      // Legenda (só quando há mais de uma série)
      let y = base + 20
      if (series.length > 1) {
        let x = MARGEM
        series.forEach((s) => {
          doc.rect(x, y + 1, 8, 8).fill(s.cor)
          doc.font('Helvetica').fontSize(8).fillColor(COR.texto).text(s.nome, x + 12, y, { lineBreak: false })
          x += 80
        })
        y += 14
      }
      doc.y = y + 4
    },

    nota(texto) {
      doc.moveDown(0.4)
      doc.font('Helvetica-Oblique').fontSize(7.5).fillColor(COR.suave).text(texto, MARGEM, doc.y, { width: LARGURA })
    },

    /** "Serra Alta Mineração · Relatório de novembro de 2026 · Página 1 de 3" em todas as páginas */
    rodapes(mes) {
      const { start, count } = doc.bufferedPageRange()
      for (let i = start; i < start + count; i++) {
        doc.switchToPage(i)
        // Escrever abaixo da margem faria o pdfkit criar uma página nova: zera a margem antes
        doc.page.margins.bottom = 0
        doc.font('Helvetica').fontSize(7.5).fillColor(COR.suave)
          .text(`${EMPRESA.nome} · Relatório de ${mesPorExtenso(mes)}`, MARGEM, 842 - 35, { lineBreak: false })
          .text(`Página ${i + 1} de ${count}`, MARGEM, 842 - 35, { width: LARGURA, align: 'right', lineBreak: false })
      }
    },
  }
}
