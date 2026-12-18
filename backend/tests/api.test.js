// Testes de integração da API — rodam com: npm test
// Usam um PostgreSQL embutido (PGlite) só na memória, então não mexem nos seus dados.
process.env.NODE_ENV = 'test'
process.env.PGLITE_DIR = ':memory:'
delete process.env.DATABASE_URL // nunca rodar os testes no banco do Railway

import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

const { app } = await import('../src/app.js')
const { seed } = await import('../src/database/seed.js')
const { caixaDeTeste } = await import('../src/utils/email.js')
const { db, fecharBanco } = await import('../src/database/connection.js')

const login = async (email) => {
  const res = await request(app).post('/api/auth/login').send({ email, senha: 'serra123' })
  return res.body.token
}

let tokenAdmin
let tokenRh

before(async () => {
  await seed()
  tokenAdmin = await login('admin@serraalta.com')
  tokenRh = await login('rh@serraalta.com')
})

after(() => fecharBanco())

describe('autenticação', () => {
  test('recusa senha errada', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@serraalta.com', senha: 'errada123' })
    assert.equal(res.status, 401)
  })

  test('bloqueia rota privada sem token', async () => {
    const res = await request(app).get('/api/funcionarios')
    assert.equal(res.status, 401)
  })

  test('RH não acessa o financeiro', async () => {
    const res = await request(app).get('/api/lancamentos').set('Authorization', `Bearer ${tokenRh}`)
    assert.equal(res.status, 403)
  })

  test('dashboard do RH não traz dados financeiros', async () => {
    const res = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenRh}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.financeiro, null)
    assert.ok(res.body.pessoas)
  })

  test('atividade do site: 8 semanas, e denúncias só para o admin', async () => {
    const rh = (await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenRh}`)).body.site
    assert.equal(rh.semanas.length, 8)
    assert.equal(typeof rh.semanas[0].mensagens, 'number')
    assert.equal(typeof rh.candidaturasNovas, 'number')
    assert.equal(rh.denunciasAbertas, null)

    const admin = (await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenAdmin}`)).body.site
    assert.equal(typeof admin.denunciasAbertas, 'number')

    // Financeiro não vê nada do site
    const financeiro = await login('financeiro@serraalta.com')
    const semSite = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${financeiro}`)
    assert.equal(semSite.body.site, null)
  })
})

describe('usuários do painel e perfil gerente', () => {
  const comAdmin = (req) => req.set('Authorization', `Bearer ${tokenAdmin}`)
  /** Tira o token do link do último e-mail enviado para esse endereço. */
  const tokenDoConvite = (para) => caixaDeTeste.findLast((e) => e.para === para)?.texto.match(/token=([\w-]+)/)?.[1]

  test('gerente vê tudo, menos denúncias e usuários', async () => {
    const gerente = await login('gerente@serraalta.com')
    const auth = { Authorization: `Bearer ${gerente}` }
    for (const rota of ['/api/lancamentos', '/api/producao', '/api/funcionarios', '/api/candidaturas', '/api/contatos']) {
      assert.equal((await request(app).get(rota).set(auth)).status, 200, rota)
    }
    assert.equal((await request(app).get('/api/denuncias').set(auth)).status, 403)
    assert.equal((await request(app).get('/api/usuarios').set(auth)).status, 403)
  })

  test('só o admin gerencia usuários', async () => {
    const res = await request(app).post('/api/usuarios').set('Authorization', `Bearer ${tokenRh}`)
      .send({ nome: 'Tentativa Indevida', email: 'x@serraalta.com', papel: 'admin' })
    assert.equal(res.status, 403)
  })

  test('admin cria usuário, que recebe convite e cria a própria senha', async () => {
    const criado = await comAdmin(request(app).post('/api/usuarios'))
      .send({ nome: 'Nova Pessoa', email: 'Nova@SerraAlta.com', papel: 'financeiro' })
    assert.equal(criado.status, 201)
    assert.equal(criado.body.email, 'nova@serraalta.com')
    assert.equal(criado.body.senha_hash, undefined)

    const repetido = await comAdmin(request(app).post('/api/usuarios'))
      .send({ nome: 'Outra Pessoa', email: 'nova@serraalta.com', papel: 'rh' })
    assert.equal(repetido.status, 409)

    // Antes de criar a senha, não consegue entrar com nenhuma senha
    const semSenha = await request(app).post('/api/auth/login').send({ email: 'nova@serraalta.com', senha: 'serra123' })
    assert.equal(semSenha.status, 401)

    const token = tokenDoConvite('nova@serraalta.com')
    assert.match(caixaDeTeste.at(-1).texto, /Financeiro/)
    const senha = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'MinhaSenha2026' })
    assert.equal(senha.status, 200)

    const entrou = await request(app).post('/api/auth/login').send({ email: 'nova@serraalta.com', senha: 'MinhaSenha2026' })
    assert.equal(entrou.status, 200)
    assert.equal(entrou.body.usuario.papel, 'financeiro')
  })

  test('desativar ou trocar o perfil vale na hora, mesmo para quem já está logado', async () => {
    const { body: lista } = await comAdmin(request(app).get('/api/usuarios'))
    const pessoa = lista.find((u) => u.email === 'nova@serraalta.com')
    const tokenPessoa = (await request(app).post('/api/auth/login').send({ email: 'nova@serraalta.com', senha: 'MinhaSenha2026' })).body.token
    const auth = { Authorization: `Bearer ${tokenPessoa}` }

    // Vira RH: o mesmo token perde o financeiro e ganha funcionários
    await comAdmin(request(app).put(`/api/usuarios/${pessoa.id}`)).send({ nome: pessoa.nome, papel: 'rh', ativo: true })
    assert.equal((await request(app).get('/api/lancamentos').set(auth)).status, 403)
    assert.equal((await request(app).get('/api/funcionarios').set(auth)).status, 200)

    // Desativada: o token deixa de valer, o login é recusado e o "Esqueceu a senha?" não manda nada
    await comAdmin(request(app).put(`/api/usuarios/${pessoa.id}`)).send({ nome: pessoa.nome, papel: 'rh', ativo: false })
    assert.equal((await request(app).get('/api/funcionarios').set(auth)).status, 401)
    const login2 = await request(app).post('/api/auth/login').send({ email: 'nova@serraalta.com', senha: 'MinhaSenha2026' })
    assert.equal(login2.status, 403)
    const antes = caixaDeTeste.length
    await request(app).post('/api/auth/esqueci-senha').send({ email: 'nova@serraalta.com' })
    assert.equal(caixaDeTeste.length, antes)
    const convite = await comAdmin(request(app).post(`/api/usuarios/${pessoa.id}/convite`))
    assert.equal(convite.status, 400)
  })

  test('admin não tira o próprio acesso', async () => {
    const { body: lista } = await comAdmin(request(app).get('/api/usuarios'))
    const admin = lista.find((u) => u.email === 'admin@serraalta.com')
    const rebaixar = await comAdmin(request(app).put(`/api/usuarios/${admin.id}`)).send({ nome: admin.nome, papel: 'rh', ativo: true })
    assert.equal(rebaixar.status, 400)
    const desativar = await comAdmin(request(app).put(`/api/usuarios/${admin.id}`)).send({ nome: admin.nome, papel: 'admin', ativo: false })
    assert.equal(desativar.status, 400)
  })
})

describe('funcionários', () => {
  test('cria, edita e remove', async () => {
    const auth = { Authorization: `Bearer ${tokenAdmin}` }
    const novo = {
      nome: 'Teste da Silva', email: 'teste@serraalta.com', cargo: 'Geólogo', setor: 'Geologia',
      unidade_id: 1, salario: 12000, admissao: '2026-01-10', turno: 'Administrativo', status: 'ativo',
    }
    const criado = await request(app).post('/api/funcionarios').set(auth).send(novo)
    assert.equal(criado.status, 201)
    assert.match(criado.body.matricula, /^SA\d{5}$/)

    const editado = await request(app).put(`/api/funcionarios/${criado.body.id}`).set(auth).send({ ...novo, salario: 13000 })
    assert.equal(editado.body.salario, 13000)
    assert.equal(editado.body.matricula, criado.body.matricula)

    const removido = await request(app).delete(`/api/funcionarios/${criado.body.id}`).set(auth)
    assert.equal(removido.status, 204)
  })

  test('valida os campos', async () => {
    const res = await request(app)
      .post('/api/funcionarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'A', salario: -5 })
    assert.equal(res.status, 400)
    assert.ok(res.body.detalhes.nome)
    assert.ok(res.body.detalhes.salario)
  })
})

describe('financeiro', () => {
  test('rejeita categoria que não combina com o tipo', async () => {
    const res = await request(app)
      .post('/api/lancamentos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ tipo: 'receita', descricao: 'Teste', categoria: 'Combustível', valor: 100, data: '2026-01-01' })
    assert.equal(res.status, 400)
    assert.ok(res.body.detalhes.categoria)
  })

  test('filtra por tipo e devolve totais', async () => {
    const res = await request(app).get('/api/lancamentos?tipo=despesa').set('Authorization', `Bearer ${tokenAdmin}`)
    assert.equal(res.status, 200)
    assert.ok(res.body.itens.every((l) => l.tipo === 'despesa'))
    assert.equal(res.body.totais.receitas, 0)
  })
})

describe('canal de denúncias', () => {
  test('denúncia anônima gera protocolo e descarta dados pessoais', async () => {
    const res = await request(app).post('/api/public/denuncias').send({
      categoria: 'Segurança do trabalho',
      descricao: 'Equipamento de proteção coletiva removido da correia transportadora 2.',
      anonimo: true,
      nome: 'Não deveria ser salvo',
      email: 'nao@salvar.com',
    })
    assert.equal(res.status, 201)
    assert.match(res.body.protocolo, /^SA-[A-Z0-9]{4}-[A-Z0-9]{4}$/)

    const lista = await request(app).get('/api/denuncias').set('Authorization', `Bearer ${tokenAdmin}`)
    const salva = lista.body.find((d) => d.protocolo === res.body.protocolo)
    assert.equal(salva.anonimo, 1)
    assert.equal(salva.nome, null)
    assert.equal(salva.email, null)
  })

  test('denúncia identificada exige nome e e-mail', async () => {
    const res = await request(app).post('/api/public/denuncias').send({
      categoria: 'Outros', descricao: 'Descrição com mais de trinta caracteres para passar.', anonimo: false,
    })
    assert.equal(res.status, 400)
    assert.ok(res.body.detalhes.nome)
    assert.ok(res.body.detalhes.email)
  })

  test('consulta pelo protocolo mostra só o andamento', async () => {
    const res = await request(app).get('/api/public/denuncias/sa-demo-2026')
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'em_analise')
    assert.ok(res.body.resposta)
    assert.equal(res.body.descricao, undefined)
    assert.equal(res.body.nome, undefined)
  })

  test('protocolo inexistente devolve 404', async () => {
    const res = await request(app).get('/api/public/denuncias/SA-ZZZZ-ZZZZ')
    assert.equal(res.status, 404)
  })

  test('só o admin vê e responde denúncias', async () => {
    const rh = await request(app).get('/api/denuncias').set('Authorization', `Bearer ${tokenRh}`)
    assert.equal(rh.status, 403)

    const lista = await request(app).get('/api/denuncias').set('Authorization', `Bearer ${tokenAdmin}`)
    const alvo = lista.body.find((d) => d.protocolo === 'SA-7KQ2-M9XH')
    const atualizada = await request(app)
      .patch(`/api/denuncias/${alvo.id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ status: 'em_analise', resposta: 'Caso encaminhado ao comitê de ética.' })
    assert.equal(atualizada.body.status, 'em_analise')

    const publica = await request(app).get('/api/public/denuncias/SA-7KQ2-M9XH')
    assert.equal(publica.body.resposta, 'Caso encaminhado ao comitê de ética.')
  })
})

describe('site público', () => {
  test('lista só vagas ativas', async () => {
    const res = await request(app).get('/api/public/vagas')
    assert.equal(res.status, 200)
    assert.ok(res.body.length > 0)
    assert.ok(res.body.every((v) => !('ativa' in v) || v.ativa === 1))
  })

  test('recebe mensagem de contato e ela aparece no painel', async () => {
    const enviada = await request(app).post('/api/public/contato').send({
      nome: 'Maria Teste', email: 'maria@exemplo.com', assunto: 'Imprensa', mensagem: 'Gostaria de uma entrevista.',
    })
    assert.equal(enviada.status, 201)

    const lista = await request(app).get('/api/contatos').set('Authorization', `Bearer ${tokenRh}`)
    assert.ok(lista.body.some((c) => c.id === enviada.body.id && c.lido === 0))
  })

  test('descarta envio de robô (honeypot preenchido)', async () => {
    const res = await request(app).post('/api/public/contato').send({
      nome: 'Robô', email: 'bot@exemplo.com', assunto: 'Outros', mensagem: 'spam spam spam', site: 'http://spam',
    })
    assert.equal(res.status, 400)
  })
})

describe('área do candidato', () => {
  const PDF = Buffer.from('%PDF-1.4\n% currículo de teste\n%%EOF\n', 'latin1')
  let token
  let vagaId

  before(async () => {
    const res = await request(app).post('/api/public/conta/cadastro').send({
      nome: 'Pessoa Teste', email: 'pessoa@exemplo.com', senha: 'segura123', aceite: true,
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.conta.senha_hash, undefined)
    token = res.body.token
    vagaId = (await request(app).get('/api/public/vagas')).body[0].id
  })

  const comConta = (req) => req.set('Authorization', `Bearer ${token}`)

  test('cadastro recusa e-mail repetido e senha fraca', async () => {
    const repetido = await request(app).post('/api/public/conta/cadastro').send({
      nome: 'Outra Pessoa', email: 'pessoa@exemplo.com', senha: 'segura123', aceite: true,
    })
    assert.equal(repetido.status, 409)
    const fraca = await request(app).post('/api/public/conta/cadastro').send({
      nome: 'Outra Pessoa', email: 'outra@exemplo.com', senha: '12345678', aceite: true,
    })
    assert.equal(fraca.status, 400)
  })

  test('login da conta funciona e o token NÃO abre o painel', async () => {
    const login = await request(app).post('/api/public/conta/login').send({ email: 'pessoa@exemplo.com', senha: 'segura123' })
    assert.equal(login.status, 200)
    const painel = await request(app).get('/api/funcionarios').set('Authorization', `Bearer ${login.body.token}`)
    assert.equal(painel.status, 401)
    // E o token do painel também não abre a área do candidato
    const inverso = await request(app).get('/api/public/conta/me').set('Authorization', `Bearer ${tokenAdmin}`)
    assert.equal(inverso.status, 401)
  })

  test('vagas públicas mostram escolaridade e quantidade', async () => {
    const [vaga] = (await request(app).get('/api/public/vagas')).body
    assert.ok('escolaridade' in vaga && 'experiencia' in vaga && vaga.quantidade >= 1)
  })

  test('só aceita currículo em PDF de verdade', async () => {
    const falso = await comConta(request(app).put('/api/public/conta/me/curriculo'))
      .set('Content-Type', 'application/pdf')
      .send(Buffer.from('não sou um pdf'))
    assert.equal(falso.status, 400)
  })

  test('candidatura exige currículo, depois funciona uma vez só', async () => {
    const semCv = await comConta(request(app).post('/api/public/conta/me/candidaturas')).send({ vaga_id: vagaId })
    assert.equal(semCv.status, 400)

    const cv = await comConta(request(app).put('/api/public/conta/me/curriculo'))
      .set('Content-Type', 'application/pdf')
      .set('X-Nome-Arquivo', encodeURIComponent('../../meu currículo.pdf'))
      .send(PDF)
    assert.equal(cv.status, 200)
    assert.equal(cv.body.curriculo.nome_arquivo, 'meu currículo.pdf') // caminho removido

    const ok = await comConta(request(app).post('/api/public/conta/me/candidaturas')).send({ vaga_id: vagaId, mensagem: 'Tenho interesse!' })
    assert.equal(ok.status, 201)
    assert.equal(ok.body.status, 'enviada')

    const repetida = await comConta(request(app).post('/api/public/conta/me/candidaturas')).send({ vaga_id: vagaId })
    assert.equal(repetida.status, 409)
  })

  test('RH vê a candidatura, baixa o currículo e muda o status', async () => {
    const lista = await request(app).get(`/api/candidaturas?vaga_id=${vagaId}`).set('Authorization', `Bearer ${tokenRh}`)
    const minha = lista.body.find((c) => c.email === 'pessoa@exemplo.com')
    assert.ok(minha)

    const pdf = await request(app).get(`/api/candidaturas/${minha.id}/curriculo`).set('Authorization', `Bearer ${tokenRh}`)
    assert.equal(pdf.status, 200)
    assert.equal(pdf.headers['content-type'], 'application/pdf')

    const emailsAntes = caixaDeTeste.length
    const mudar = (corpo) => request(app).patch(`/api/candidaturas/${minha.id}`).set('Authorization', `Bearer ${tokenRh}`).send(corpo)

    await mudar({ status: 'entrevista' })
    const minhas = await comConta(request(app).get('/api/public/conta/me/candidaturas'))
    assert.equal(minhas.body.find((c) => c.id === minha.id).status, 'entrevista')

    // O candidato recebe um e-mail avisando da entrevista, com o link da área dele
    assert.equal(caixaDeTeste.length, emailsAntes + 1)
    const aviso = caixaDeTeste.at(-1)
    assert.equal(aviso.para, 'pessoa@exemplo.com')
    assert.match(aviso.assunto, /entrevista/i)
    assert.match(aviso.texto, /localhost:5173\/minha-area/)

    // Salvar o mesmo status de novo, ou desmarcar o aviso, não manda e-mail
    await mudar({ status: 'entrevista' })
    await mudar({ status: 'em_analise', avisar: false })
    await mudar({ status: 'entrevista', avisar: false })
    assert.equal(caixaDeTeste.length, emailsAntes + 1)

    // Já avançou: não dá mais para desistir
    const desistir = await comConta(request(app).delete(`/api/public/conta/me/candidaturas/${minha.id}`))
    assert.equal(desistir.status, 400)
  })

  test('histórico de denúncias: identificada aparece, anônima não', async () => {
    const base = { categoria: 'Segurança do trabalho', descricao: 'Relato de teste com mais de trinta caracteres para validar.' }
    const identificada = await comConta(request(app).post('/api/public/denuncias')).send({
      ...base, anonimo: false, nome: 'Pessoa Teste', email: 'pessoa@exemplo.com',
    })
    const anonima = await comConta(request(app).post('/api/public/denuncias')).send({ ...base, anonimo: true })

    const historico = await comConta(request(app).get('/api/public/conta/me/denuncias'))
    const protocolos = historico.body.map((d) => d.protocolo)
    assert.ok(protocolos.includes(identificada.body.protocolo))
    assert.ok(!protocolos.includes(anonima.body.protocolo))
  })

  test('excluir a conta apaga candidaturas e currículo', async () => {
    const errada = await comConta(request(app).delete('/api/public/conta/me')).send({ senha: 'errada' })
    assert.equal(errada.status, 400)
    const ok = await comConta(request(app).delete('/api/public/conta/me')).send({ senha: 'segura123' })
    assert.equal(ok.status, 204)
    const lista = await request(app).get('/api/candidaturas').set('Authorization', `Bearer ${tokenRh}`)
    assert.ok(!lista.body.some((c) => c.email === 'pessoa@exemplo.com'))
  })
})

describe('esqueceu a senha', () => {
  /** Tira o token do link que foi "enviado" no último e-mail para esse endereço. */
  const tokenDoEmail = (para) => {
    const email = caixaDeTeste.findLast((e) => e.para === para)
    return email?.texto.match(/token=([\w-]+)/)?.[1]
  }

  test('e-mail que não existe recebe a mesma resposta e nenhum e-mail sai', async () => {
    const antes = caixaDeTeste.length
    const existe = await request(app).post('/api/auth/esqueci-senha').send({ email: 'operacoes@serraalta.com' })
    const naoExiste = await request(app).post('/api/auth/esqueci-senha').send({ email: 'ninguem@serraalta.com' })
    assert.equal(existe.status, 200)
    assert.equal(naoExiste.status, 200)
    assert.deepEqual(existe.body, naoExiste.body) // não revela quem tem conta
    assert.equal(caixaDeTeste.length, antes + 1)
  })

  test('painel: o link troca a senha uma vez só', async () => {
    await request(app).post('/api/auth/esqueci-senha').send({ email: 'operacoes@serraalta.com' })
    const token = tokenDoEmail('operacoes@serraalta.com')
    assert.ok(token)
    assert.match(caixaDeTeste.at(-1).texto, /localhost:5174\/redefinir-senha\?token=/)

    const fraca = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'abc' })
    assert.equal(fraca.status, 400)

    const ok = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'novaSenha2026' })
    assert.equal(ok.status, 200)

    const deNovo = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'outraSenha2026' })
    assert.equal(deNovo.status, 400)

    const antiga = await request(app).post('/api/auth/login').send({ email: 'operacoes@serraalta.com', senha: 'serra123' })
    assert.equal(antiga.status, 401)
    const nova = await request(app).post('/api/auth/login').send({ email: 'operacoes@serraalta.com', senha: 'novaSenha2026' })
    assert.equal(nova.status, 200)
  })

  test('pedir de novo cancela o link anterior', async () => {
    await request(app).post('/api/public/conta/esqueci-senha').send({ email: 'candidato@exemplo.com' })
    const primeiro = tokenDoEmail('candidato@exemplo.com')
    await request(app).post('/api/public/conta/esqueci-senha').send({ email: 'candidato@exemplo.com' })
    const segundo = tokenDoEmail('candidato@exemplo.com')
    assert.notEqual(primeiro, segundo)

    const velho = await request(app).post('/api/public/conta/redefinir-senha').send({ token: primeiro, senha: 'novaSenha2026' })
    assert.equal(velho.status, 400)
    const atual = await request(app).post('/api/public/conta/redefinir-senha').send({ token: segundo, senha: 'novaSenha2026' })
    assert.equal(atual.status, 200)

    const login = await request(app).post('/api/public/conta/login').send({ email: 'candidato@exemplo.com', senha: 'novaSenha2026' })
    assert.equal(login.status, 200)
  })

  test('link do site não serve no painel (e vice-versa)', async () => {
    await request(app).post('/api/public/conta/esqueci-senha').send({ email: 'candidato@exemplo.com' })
    const token = tokenDoEmail('candidato@exemplo.com')
    assert.match(caixaDeTeste.at(-1).texto, /localhost:5173\/redefinir-senha\?token=/)
    const noPainel = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'novaSenha2026' })
    assert.equal(noPainel.status, 400)
  })

  test('link expirado não funciona', async () => {
    await request(app).post('/api/auth/esqueci-senha').send({ email: 'financeiro@serraalta.com' })
    const token = tokenDoEmail('financeiro@serraalta.com')
    await db.run("UPDATE redefinicoes_senha SET expira_em = '2000-01-01T00:00:00.000Z'")
    const res = await request(app).post('/api/auth/redefinir-senha').send({ token, senha: 'novaSenha2026' })
    assert.equal(res.status, 400)
  })

  test('token inventado não funciona', async () => {
    const res = await request(app).post('/api/auth/redefinir-senha').send({ token: 'x'.repeat(43), senha: 'novaSenha2026' })
    assert.equal(res.status, 400)
  })
})

describe('histórico de atividades', () => {
  const comAdmin = (req) => req.set('Authorization', `Bearer ${tokenAdmin}`)
  const historico = async (query = '') => (await comAdmin(request(app).get(`/api/atividades${query}`))).body

  test('só o admin vê o histórico', async () => {
    const res = await request(app).get('/api/atividades').set('Authorization', `Bearer ${tokenRh}`)
    assert.equal(res.status, 403)
    const gerente = await login('gerente@serraalta.com')
    assert.equal((await request(app).get('/api/atividades').set('Authorization', `Bearer ${gerente}`)).status, 403)
  })

  test('o login fica registrado', async () => {
    const entradas = await historico('?modulo=acesso')
    assert.ok(entradas.some((a) => a.descricao === 'Entrou no painel' && a.usuario_nome))
  })

  test('cadastrar e excluir ficam registrados com quem fez', async () => {
    const criado = await comAdmin(request(app).post('/api/equipamentos'))
      .send({ codigo: 'TST-99', nome: 'Escavadeira de teste', tipo: 'Escavadeira', status: 'operando' })
    assert.equal(criado.status, 201)
    assert.equal((await comAdmin(request(app).delete(`/api/equipamentos/${criado.body.id}`))).status, 204)

    const lista = await historico('?modulo=equipamentos')
    const [excluiu, cadastrou] = lista // mais recente primeiro
    assert.equal(excluiu.descricao, 'Excluiu o equipamento TST-99 (Escavadeira de teste)')
    assert.equal(cadastrou.descricao, 'Cadastrou o equipamento TST-99 (Escavadeira de teste)')
    assert.equal(excluiu.item_id, criado.body.id)
    const { body: eu } = await comAdmin(request(app).get('/api/auth/me'))
    assert.equal(excluiu.usuario_id, eu.id)
    assert.equal(excluiu.usuario_nome, eu.nome)
  })

  test('busca e exportação em CSV', async () => {
    const achados = await historico('?busca=tst-99')
    assert.equal(achados.length, 2)
    const csv = await comAdmin(request(app).get('/api/atividades/export.csv?modulo=equipamentos'))
    assert.equal(csv.status, 200)
    assert.match(csv.text, /Excluiu o equipamento TST-99/)
  })

  test('denúncia: o histórico guarda só protocolo e status, nunca o conteúdo', async () => {
    const { body: denuncias } = await comAdmin(request(app).get('/api/denuncias'))
    const d = denuncias[0]
    const novo = d.status === 'concluida' ? 'em_analise' : 'concluida'
    await comAdmin(request(app).patch(`/api/denuncias/${d.id}`)).send({ status: novo, resposta: 'Resposta de teste' })

    const [registro] = await historico('?modulo=denuncias')
    assert.match(registro.descricao, new RegExp(d.protocolo))
    assert.ok(!registro.descricao.includes(d.descricao.slice(0, 20)))
    assert.ok(!registro.descricao.includes('Resposta de teste'))
  })
})

const { dadosDoRelatorio, somarMeses, mesAtual } = await import('../src/modules/relatorios/relatorios.dados.js')

describe('relatório mensal em PDF', () => {
  const mesPassado = somarMeses(mesAtual(), -1)

  test('admin baixa o PDF do último mês fechado', async () => {
    const res = await request(app).get('/api/relatorios/mensal.pdf').set('Authorization', `Bearer ${tokenAdmin}`)
      .buffer(true).parse((r, cb) => { const p = []; r.on('data', (c) => p.push(c)); r.on('end', () => cb(null, Buffer.concat(p))) })
    assert.equal(res.status, 200)
    assert.equal(res.headers['content-type'], 'application/pdf')
    assert.match(res.headers['content-disposition'], new RegExp(`relatorio-${mesPassado}\\.pdf`))
    assert.equal(res.body.subarray(0, 5).toString(), '%PDF-')
  })

  test('RH não tem relatório; mês inválido ou futuro é recusado', async () => {
    assert.equal((await request(app).get('/api/relatorios/mensal.pdf').set('Authorization', `Bearer ${tokenRh}`)).status, 403)
    const comAdmin = (q) => request(app).get(`/api/relatorios/mensal.pdf${q}`).set('Authorization', `Bearer ${tokenAdmin}`)
    assert.equal((await comAdmin('?mes=2026-13')).status, 400)
    assert.equal((await comAdmin(`?mes=${somarMeses(mesAtual(), 1)}`)).status, 400)
  })

  test('cada perfil recebe só as seções que pode ver', async () => {
    const financeiro = await dadosDoRelatorio(mesPassado, 'financeiro')
    assert.ok(financeiro.financeiro)
    assert.equal(financeiro.producao, null)

    const operacoes = await dadosDoRelatorio(mesPassado, 'operacoes')
    assert.equal(operacoes.financeiro, null)
    assert.ok(operacoes.producao)

    // Os números batem: resultado = receitas - despesas, e o total da produção é a soma das unidades
    const { financeiro: f, producao: p } = await dadosDoRelatorio(mesPassado, 'admin')
    assert.equal(f.atual.resultado, f.atual.receitas - f.atual.despesas)
    assert.equal(f.serie.length, 6)
    assert.equal(p.atual.toneladas, p.porUnidade.reduce((s, u) => s + u.toneladas, 0))
  })
})
