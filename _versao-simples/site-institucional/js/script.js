// ===== MENU MOBILE =====
const menuBtn = document.querySelector('#menuBtn')
const menu = document.querySelector('#menu')

menuBtn.addEventListener('click', () => {
    menu.classList.toggle('aberto')
})

// Fecha o menu ao clicar em um link (no celular)
menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => menu.classList.remove('aberto'))
})

// ===== CONTADOR ANIMADO DOS NÚMEROS =====
function animarNumero(elemento) {
    const alvo = Number(elemento.dataset.alvo)
    const duracao = 1500 // em milissegundos
    const inicio = performance.now()

    function passo(agora) {
        const progresso = Math.min((agora - inicio) / duracao, 1)
        elemento.textContent = Math.floor(progresso * alvo).toLocaleString('pt-BR')
        if (progresso < 1) requestAnimationFrame(passo)
    }

    requestAnimationFrame(passo)
}

// Só anima quando a seção aparece na tela
const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
            animarNumero(entrada.target)
            observador.unobserve(entrada.target)
        }
    })
})

document.querySelectorAll('[data-alvo]').forEach((num) => observador.observe(num))

// ===== FORMULÁRIO DE CONTATO =====
const form = document.querySelector('#formContato')
const aviso = document.querySelector('#formAviso')

form.addEventListener('submit', (evento) => {
    evento.preventDefault() // impede a página de recarregar

    const nome = document.querySelector('#nome').value.trim()
    const email = document.querySelector('#email').value.trim()
    const assunto = document.querySelector('#assunto').value
    const mensagem = document.querySelector('#mensagem').value.trim()

    if (!nome || !email || !assunto || !mensagem) {
        mostrarAviso('Preencha todos os campos.', 'erro')
        return
    }

    if (!email.includes('@') || !email.includes('.')) {
        mostrarAviso('Digite um e-mail válido.', 'erro')
        return
    }

    // Aqui seria o envio para um servidor. Como é um site de teste, só simulamos.
    mostrarAviso(`Obrigado, ${nome}! Sua mensagem foi enviada.`, 'ok')
    form.reset()
})

function mostrarAviso(texto, tipo) {
    aviso.textContent = texto
    aviso.className = `form__aviso ${tipo}`
}

// ===== ANO NO RODAPÉ =====
document.querySelector('#ano').textContent = new Date().getFullYear()
