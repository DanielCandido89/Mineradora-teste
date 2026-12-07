// =====================================================================
//  PAINEL DE GESTÃO — SERRA ALTA MINERAÇÃO
//  Os dados ficam salvos no localStorage do navegador.
// =====================================================================

const CHAVE_FUNC = 'serraAlta_funcionarios'
const CHAVE_LANC = 'serraAlta_lancamentos'

const CATEGORIAS = {
    receita: ['Venda de minério de ferro', 'Venda de cobre', 'Venda de ouro', 'Outras receitas'],
    despesa: ['Folha de pagamento', 'Combustível', 'Manutenção de máquinas', 'Energia elétrica', 'Licenças e impostos', 'Transporte', 'Outras despesas']
}

// ===================== FUNÇÕES AUXILIARES =====================

function formatarDinheiro(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// '2026-12-04' -> '04/12/2026'
function formatarData(dataISO) {
    const [ano, mes, dia] = dataISO.split('-')
    return `${dia}/${mes}/${ano}`
}

// Retorna 'AAAA-MM-DD' de hoje
function hojeISO() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Evita que textos digitados pelo usuário virem HTML
function escapar(texto) {
    const div = document.createElement('div')
    div.textContent = texto
    return div.innerHTML
}

function gerarId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function salvar() {
    localStorage.setItem(CHAVE_FUNC, JSON.stringify(funcionarios))
    localStorage.setItem(CHAVE_LANC, JSON.stringify(lancamentos))
}

// ===================== DADOS DE EXEMPLO =====================

function dadosExemploFuncionarios() {
    return [
        { id: gerarId(), nome: 'Carlos Menezes', cargo: 'Operador de escavadeira', setor: 'Extração', salario: 5200, admissao: '2019-03-11' },
        { id: gerarId(), nome: 'Juliana Prado', cargo: 'Engenheira de minas', setor: 'Extração', salario: 14800, admissao: '2017-08-01' },
        { id: gerarId(), nome: 'Roberto Lima', cargo: 'Técnico de manutenção', setor: 'Manutenção', salario: 6100, admissao: '2021-01-18' },
        { id: gerarId(), nome: 'Ana Souza', cargo: 'Analista ambiental', setor: 'Meio Ambiente', salario: 7900, admissao: '2022-05-09' },
        { id: gerarId(), nome: 'Marcos Teixeira', cargo: 'Técnico de segurança', setor: 'Segurança', salario: 6500, admissao: '2020-10-26' },
        { id: gerarId(), nome: 'Fernanda Rocha', cargo: 'Operadora de planta', setor: 'Beneficiamento', salario: 4800, admissao: '2023-02-13' },
        { id: gerarId(), nome: 'Paulo Henrique', cargo: 'Gerente financeiro', setor: 'Administrativo', salario: 16500, admissao: '2016-06-20' }
    ]
}

// Gera lançamentos para os últimos 6 meses, a partir da data de hoje
function dadosExemploLancamentos() {
    const lista = []
    const hoje = new Date()

    for (let i = 5; i >= 0; i--) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
        const prefixo = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const variacao = 1 + (Math.random() * 0.3 - 0.15) // ±15%

        lista.push(
            { id: gerarId(), tipo: 'receita', descricao: 'Lote de minério de ferro', categoria: 'Venda de minério de ferro', valor: Math.round(480000 * variacao), data: `${prefixo}-05` },
            { id: gerarId(), tipo: 'receita', descricao: 'Contrato de cobre', categoria: 'Venda de cobre', valor: Math.round(150000 * variacao), data: `${prefixo}-12` },
            { id: gerarId(), tipo: 'receita', descricao: 'Venda de ouro', categoria: 'Venda de ouro', valor: Math.round(90000 * variacao), data: `${prefixo}-20` },
            { id: gerarId(), tipo: 'despesa', descricao: 'Diesel da frota', categoria: 'Combustível', valor: Math.round(110000 * variacao), data: `${prefixo}-03` },
            { id: gerarId(), tipo: 'despesa', descricao: 'Conta de energia', categoria: 'Energia elétrica', valor: Math.round(85000 * variacao), data: `${prefixo}-10` },
            { id: gerarId(), tipo: 'despesa', descricao: 'Manutenção preventiva', categoria: 'Manutenção de máquinas', valor: Math.round(70000 * variacao), data: `${prefixo}-15` },
            { id: gerarId(), tipo: 'despesa', descricao: 'Frete ferroviário', categoria: 'Transporte', valor: Math.round(95000 * variacao), data: `${prefixo}-18` },
            { id: gerarId(), tipo: 'despesa', descricao: 'Folha de pagamento', categoria: 'Folha de pagamento', valor: 61800, data: `${prefixo}-28` }
        )
    }
    return lista
}

// ===================== CARREGAR DADOS =====================

let funcionarios = JSON.parse(localStorage.getItem(CHAVE_FUNC)) || dadosExemploFuncionarios()
let lancamentos = JSON.parse(localStorage.getItem(CHAVE_LANC)) || dadosExemploLancamentos()
salvar()

// ===================== TROCA DE ABAS =====================

const abas = document.querySelectorAll('.aba')
const paineis = document.querySelectorAll('.painel')

abas.forEach((aba) => {
    aba.addEventListener('click', () => {
        abas.forEach((a) => a.classList.remove('ativa'))
        paineis.forEach((p) => p.classList.remove('ativo'))

        aba.classList.add('ativa')
        document.getElementById(aba.dataset.aba).classList.add('ativo')
    })
})

// =====================================================================
//  RESUMO
// =====================================================================

function renderizarResumo() {
    const totalReceitas = lancamentos
        .filter((l) => l.tipo === 'receita')
        .reduce((soma, l) => soma + l.valor, 0)

    const totalDespesas = lancamentos
        .filter((l) => l.tipo === 'despesa')
        .reduce((soma, l) => soma + l.valor, 0)

    const lucro = totalReceitas - totalDespesas
    const folha = funcionarios.reduce((soma, f) => soma + f.salario, 0)

    document.querySelector('#kpiReceitas').textContent = formatarDinheiro(totalReceitas)
    document.querySelector('#kpiDespesas').textContent = formatarDinheiro(totalDespesas)
    document.querySelector('#kpiFuncionarios').textContent = funcionarios.length
    document.querySelector('#kpiFolha').textContent = formatarDinheiro(folha)

    const kpiLucro = document.querySelector('#kpiLucro')
    kpiLucro.textContent = formatarDinheiro(lucro)
    kpiLucro.className = lucro >= 0 ? 'positivo' : 'negativo'

    renderizarGrafico()
    renderizarCategorias(totalDespesas)
}

function renderizarGrafico() {
    const grafico = document.querySelector('#grafico')
    const hoje = new Date()
    const meses = []

    // Monta os últimos 6 meses com o total de receitas e despesas
    for (let i = 5; i >= 0; i--) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
        const prefixo = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const doMes = lancamentos.filter((l) => l.data.startsWith(prefixo))

        meses.push({
            rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
            receita: doMes.filter((l) => l.tipo === 'receita').reduce((s, l) => s + l.valor, 0),
            despesa: doMes.filter((l) => l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0)
        })
    }

    // O maior valor vira 100% da altura
    const maior = Math.max(...meses.map((m) => Math.max(m.receita, m.despesa)), 1)

    grafico.innerHTML = meses.map((m) => `
        <div class="grafico__mes">
            <div class="grafico__barras">
                <div class="barra barra--receita" style="height:${(m.receita / maior) * 100}%" title="Receitas: ${formatarDinheiro(m.receita)}"></div>
                <div class="barra barra--despesa" style="height:${(m.despesa / maior) * 100}%" title="Despesas: ${formatarDinheiro(m.despesa)}"></div>
            </div>
            <span class="grafico__rotulo">${m.rotulo}</span>
        </div>
    `).join('')
}

function renderizarCategorias(totalDespesas) {
    const lista = document.querySelector('#listaCategorias')
    const porCategoria = {}

    lancamentos
        .filter((l) => l.tipo === 'despesa')
        .forEach((l) => {
            porCategoria[l.categoria] = (porCategoria[l.categoria] || 0) + l.valor
        })

    // Transforma em array e ordena do maior para o menor
    const ordenado = Object.entries(porCategoria).sort((a, b) => b[1] - a[1])

    if (ordenado.length === 0) {
        lista.innerHTML = '<li class="vazio">Nenhuma despesa registrada.</li>'
        return
    }

    lista.innerHTML = ordenado.map(([categoria, valor]) => {
        const pct = (valor / totalDespesas) * 100
        return `
            <li>
                <div class="categorias__linha">
                    <span>${escapar(categoria)}</span>
                    <strong>${pct.toFixed(1)}%</strong>
                </div>
                <div class="categorias__trilho">
                    <div class="categorias__preenchido" style="width:${pct}%"></div>
                </div>
            </li>
        `
    }).join('')
}

// =====================================================================
//  FUNCIONÁRIOS
// =====================================================================

const formFunc = document.querySelector('#formFuncionario')
const buscaFunc = document.querySelector('#buscaFunc')
const tabelaFunc = document.querySelector('#tabelaFuncionarios')

function renderizarFuncionarios() {
    const termo = buscaFunc.value.toLowerCase()

    const filtrados = funcionarios.filter((f) =>
        `${f.nome} ${f.cargo} ${f.setor}`.toLowerCase().includes(termo)
    )

    if (filtrados.length === 0) {
        tabelaFunc.innerHTML = '<tr><td colspan="6" class="vazio">Nenhum funcionário encontrado.</td></tr>'
        return
    }

    tabelaFunc.innerHTML = filtrados.map((f) => `
        <tr>
            <td><strong>${escapar(f.nome)}</strong></td>
            <td>${escapar(f.cargo)}</td>
            <td>${escapar(f.setor)}</td>
            <td>${formatarDinheiro(f.salario)}</td>
            <td>${formatarData(f.admissao)}</td>
            <td class="acoes">
                <button onclick="editarFuncionario('${f.id}')">Editar</button>
                <button class="excluir" onclick="excluirFuncionario('${f.id}')">Excluir</button>
            </td>
        </tr>
    `).join('')
}

formFunc.addEventListener('submit', (e) => {
    e.preventDefault()

    const id = document.querySelector('#funcId').value
    const dados = {
        nome: document.querySelector('#funcNome').value.trim(),
        cargo: document.querySelector('#funcCargo').value.trim(),
        setor: document.querySelector('#funcSetor').value,
        salario: Number(document.querySelector('#funcSalario').value),
        admissao: document.querySelector('#funcAdmissao').value
    }

    if (id) {
        // Editando: substitui os dados do funcionário existente
        const indice = funcionarios.findIndex((f) => f.id === id)
        funcionarios[indice] = { id, ...dados }
    } else {
        // Novo funcionário
        funcionarios.push({ id: gerarId(), ...dados })
    }

    salvar()
    limparFormFuncionario()
    atualizarTudo()
})

function editarFuncionario(id) {
    const f = funcionarios.find((func) => func.id === id)

    document.querySelector('#funcId').value = f.id
    document.querySelector('#funcNome').value = f.nome
    document.querySelector('#funcCargo').value = f.cargo
    document.querySelector('#funcSetor').value = f.setor
    document.querySelector('#funcSalario').value = f.salario
    document.querySelector('#funcAdmissao').value = f.admissao
    document.querySelector('#tituloFormFunc').textContent = `Editando: ${f.nome}`

    formFunc.scrollIntoView({ behavior: 'smooth' })
}

function excluirFuncionario(id) {
    const f = funcionarios.find((func) => func.id === id)
    if (!confirm(`Excluir ${f.nome}?`)) return

    funcionarios = funcionarios.filter((func) => func.id !== id)
    salvar()
    atualizarTudo()
}

function limparFormFuncionario() {
    formFunc.reset()
    document.querySelector('#funcId').value = ''
    document.querySelector('#tituloFormFunc').textContent = 'Novo funcionário'
}

document.querySelector('#btnCancelarFunc').addEventListener('click', limparFormFuncionario)
buscaFunc.addEventListener('input', renderizarFuncionarios)

// =====================================================================
//  FINANÇAS
// =====================================================================

const formLanc = document.querySelector('#formLancamento')
const lancTipo = document.querySelector('#lancTipo')
const lancCategoria = document.querySelector('#lancCategoria')
const filtroTipo = document.querySelector('#filtroTipo')
const filtroMes = document.querySelector('#filtroMes')
const tabelaLanc = document.querySelector('#tabelaLancamentos')

// Troca as categorias conforme o tipo (receita/despesa)
function atualizarCategorias() {
    lancCategoria.innerHTML = CATEGORIAS[lancTipo.value]
        .map((c) => `<option>${c}</option>`)
        .join('')
}

function renderizarLancamentos() {
    let filtrados = [...lancamentos]

    if (filtroTipo.value !== 'todos') {
        filtrados = filtrados.filter((l) => l.tipo === filtroTipo.value)
    }
    if (filtroMes.value) {
        filtrados = filtrados.filter((l) => l.data.startsWith(filtroMes.value))
    }

    // Mais recentes primeiro
    filtrados.sort((a, b) => b.data.localeCompare(a.data))

    const rec = filtrados.filter((l) => l.tipo === 'receita').reduce((s, l) => s + l.valor, 0)
    const desp = filtrados.filter((l) => l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0)
    document.querySelector('#totaisFiltro').innerHTML =
        `${filtrados.length} lançamentos · Receitas: <strong class="positivo">${formatarDinheiro(rec)}</strong> · ` +
        `Despesas: <strong class="negativo">${formatarDinheiro(desp)}</strong> · Saldo: <strong>${formatarDinheiro(rec - desp)}</strong>`

    if (filtrados.length === 0) {
        tabelaLanc.innerHTML = '<tr><td colspan="5" class="vazio">Nenhum lançamento encontrado.</td></tr>'
        return
    }

    tabelaLanc.innerHTML = filtrados.map((l) => `
        <tr>
            <td>${formatarData(l.data)}</td>
            <td>${escapar(l.descricao)}</td>
            <td>${escapar(l.categoria)}</td>
            <td class="${l.tipo === 'receita' ? 'positivo' : 'negativo'}">
                ${l.tipo === 'receita' ? '+' : '−'} ${formatarDinheiro(l.valor)}
            </td>
            <td class="acoes">
                <button class="excluir" onclick="excluirLancamento('${l.id}')">Excluir</button>
            </td>
        </tr>
    `).join('')
}

formLanc.addEventListener('submit', (e) => {
    e.preventDefault()

    lancamentos.push({
        id: gerarId(),
        tipo: lancTipo.value,
        descricao: document.querySelector('#lancDescricao').value.trim(),
        categoria: lancCategoria.value,
        valor: Number(document.querySelector('#lancValor').value),
        data: document.querySelector('#lancData').value
    })

    salvar()
    formLanc.reset()
    atualizarCategorias()
    document.querySelector('#lancData').value = hojeISO()
    atualizarTudo()
})

function excluirLancamento(id) {
    if (!confirm('Excluir este lançamento?')) return
    lancamentos = lancamentos.filter((l) => l.id !== id)
    salvar()
    atualizarTudo()
}

// Soma os salários de todos os funcionários e lança como despesa
document.querySelector('#btnFolha').addEventListener('click', () => {
    const total = funcionarios.reduce((s, f) => s + f.salario, 0)
    if (total === 0) {
        alert('Não há funcionários cadastrados.')
        return
    }
    if (!confirm(`Lançar folha de pagamento de ${formatarDinheiro(total)} na data de hoje?`)) return

    lancamentos.push({
        id: gerarId(),
        tipo: 'despesa',
        descricao: `Folha de pagamento (${funcionarios.length} funcionários)`,
        categoria: 'Folha de pagamento',
        valor: total,
        data: hojeISO()
    })
    salvar()
    atualizarTudo()
})

lancTipo.addEventListener('change', atualizarCategorias)
filtroTipo.addEventListener('change', renderizarLancamentos)
filtroMes.addEventListener('change', renderizarLancamentos)

// =====================================================================
//  RESTAURAR DADOS DE EXEMPLO
// =====================================================================

document.querySelector('#btnResetar').addEventListener('click', () => {
    if (!confirm('Isso apaga tudo e volta aos dados de exemplo. Continuar?')) return
    funcionarios = dadosExemploFuncionarios()
    lancamentos = dadosExemploLancamentos()
    salvar()
    atualizarTudo()
})

// =====================================================================
//  INICIALIZAÇÃO
// =====================================================================

function atualizarTudo() {
    renderizarResumo()
    renderizarFuncionarios()
    renderizarLancamentos()
}

atualizarCategorias()
document.querySelector('#lancData').value = hojeISO()
atualizarTudo()
