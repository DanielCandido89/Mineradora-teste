# Como funciona a API da Serra Alta

Guia de estudo do `backend/`. Leia na ordem, com o VS Code aberto ao lado: cada parte aponta o arquivo onde a ideia aparece no código.

---

## 1. A ideia em uma frase

A API é um programa que fica **esperando pedidos** (requisições HTTP) no endereço `http://localhost:3333/api`. Para cada pedido, ela confere quem está pedindo, confere se os dados fazem sentido, conversa com o **banco de dados** e devolve uma **resposta em JSON**.

Quem faz os pedidos:

- o **site institucional** (React): vagas, contato, denúncias, área do candidato;
- o **painel de gestão** (React): tudo que precisa de login;
- o **Insomnia**: você, testando na mão.

Os três falam a mesma língua: HTTP + JSON. A API não sabe (nem precisa saber) se quem pediu foi o site ou o Insomnia.

---

## 2. Mapa das pastas

```
backend/
  .env                  configurações secretas (senha do banco, segredo do JWT). NÃO vai para o GitHub
  package.json          dependências e comandos (npm run dev, npm test...)
  src/
    server.js           liga a API (o "botão de ligar")
    app.js              monta o Express e os middlewares globais
    routes.js           índice de todas as rotas: qual endereço vai para qual módulo
    config/env.js       lê o .env e entrega as configurações prontas
    database/
      connection.js     conversa com o PostgreSQL (db.get, db.all, db.run, transaction)
      schema.sql        as tabelas do banco
      seed.js           dados de exemplo (funcionários, produção, vagas...)
      reset.js          "npm run seed": apaga tudo e recria os dados de exemplo
    middlewares/        "porteiros" que rodam antes das rotas
      auth.js           confere o login (JWT) e as permissões
      validate.js       confere os dados recebidos (Zod)
      errorHandler.js   transforma erros em respostas bonitas (400, 404, 409, 500)
    modules/            um assunto por pasta: funcionários, vagas, financeiro...
    utils/              ferramentas pequenas: CSV, PDF, datas, e-mail, repositório
  tests/api.test.js     testes automáticos
```

A regra da organização é **um assunto por pasta** em `modules/`. Se o problema é em vagas, você sabe onde procurar: `modules/vagas/`.

---

## 3. A viagem de uma requisição

O melhor jeito de entender a API é seguir **um pedido** do começo ao fim. Vamos usar este, que o painel faz quando o RH abre a ficha de um funcionário:

```
GET http://localhost:3333/api/funcionarios/5
Authorization: Bearer eyJhbGciOi...   (o token recebido no login)
```

### Passo 0: a API já está ligada — [server.js](../backend/src/server.js)

Quando você roda `npm run dev`, o Node executa o `server.js`:

1. importa o `connection.js`, que **abre o banco** e cria as tabelas que faltam;
2. se o banco estiver vazio, coloca os dados de exemplo (`seedIfEmpty`);
3. chama `app.listen(3333)`: a partir daí a API fica esperando pedidos.

### Passo 1: os middlewares globais — [app.js](../backend/src/app.js)

Todo pedido passa primeiro por aqui, em ordem:

| Linha | O que faz |
|---|---|
| `helmet()` | Coloca cabeçalhos de segurança na resposta |
| `cors(...)` | Diz quais sites podem chamar a API pelo navegador (localhost:5173 e 5174) |
| `express.json()` | Lê o corpo do pedido em JSON e coloca em `req.body` |
| `morgan('dev')` | Escreve no terminal cada pedido: `GET /api/funcionarios/5 200 12ms` |
| `app.use('/api', routes)` | Manda o pedido para o índice de rotas |
| `notFound` / `errorHandler` | Só entram se nada respondeu ou se deu erro |

> **Middleware** é uma função que recebe o pedido, faz alguma coisa e chama `next()` para passar adiante. É uma fila de porteiros.

### Passo 2: o índice de rotas — [routes.js](../backend/src/routes.js)

```js
router.use('/auth', authRoutes)                 // aberta (login)
router.use('/public', publicoRoutes)            // aberta (site)

router.use(authenticate)                        // ← daqui para baixo, só com login
router.use('/funcionarios', authorize('funcionarios'), funcionariosRoutes)
```

O pedido é `/api/funcionarios/5`, então:

1. passa por `authenticate`, que **exige um token válido**;
2. passa por `authorize('funcionarios')`, que confere se o **papel** da pessoa pode ver funcionários;
3. chega em `funcionariosRoutes` com o resto do endereço: `/5`.

### Passo 3: "você está logado?" — [middlewares/auth.js](../backend/src/middlewares/auth.js)

```js
req.user = jwt.verify(cabecalho.slice(7), env.jwtSecret)
```

O token JWT é uma "pulseira de festa" assinada pela API no login. O `jwt.verify` confere a assinatura: se alguém tentar inventar ou alterar o token, a assinatura não bate e a resposta é **401**. Se estiver certo, os dados de dentro do token (`sub` = id do usuário, `papel`) ficam em `req.user`.

### Passo 4: "você pode ver isso?" — `authorize` no mesmo arquivo

```js
const permitidos = PERMISSOES[modulo]          // funcionarios: ['admin', 'rh']
if (!permitidos.includes(req.user?.papel)) throw new HttpError(403, ...)
```

A tabela `PERMISSOES` fica em [shared/src/index.js](../shared/src/index.js), compartilhada com o painel. Assim o painel esconde o menu e a API **bloqueia de verdade**. Esconder o botão não é segurança; quem protege é a API.

- **401** = "não sei quem você é" (sem login ou token inválido)
- **403** = "sei quem você é, mas você não pode" (ex.: RH tentando ver o financeiro)

### Passo 5: a rota — [modules/funcionarios/funcionarios.routes.js](../backend/src/modules/funcionarios/funcionarios.routes.js)

```js
router.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await buscar(req.valid.params.id))
})
```

- `'/:id'`: o `:id` é uma variável. Em `/5`, `id` vale `"5"` (texto!).
- `validate({ params: idParams })`: confere se o `id` é um número inteiro positivo e converte `"5"` em `5`. O resultado fica em `req.valid.params`.
- `async` / `await`: a rota **espera** o banco responder (explicado na parte 5).
- `res.json(...)`: devolve a resposta em JSON, com status **200**.

### Passo 6: o banco — `buscar` no mesmo arquivo

```js
const buscar = async (id) => {
  const f = await db.get(`${SELECT} WHERE f.id = ?`, id)
  if (!f) throw notFoundError('Funcionário')       // vira 404
  return f
}
```

O `?` é um **marcador**: o valor (`5`) vai separado do SQL. Veja na parte 5 por que isso é importante.

### Passo 7: a resposta volta

O Express transforma o objeto em JSON e manda de volta. O painel recebe:

```json
{ "id": 5, "matricula": "SA00005", "nome": "Camila Menezes", "cargo": "...", "unidade_nome": "...", ... }
```

**E se algo der errado em qualquer passo?** Alguém faz `throw new HttpError(404, ...)`. O Express 5 pega o erro sozinho (até dentro de `async`) e entrega ao `errorHandler`, que responde `{ "erro": "Funcionário não encontrado" }` com status 404.

---

## 4. As peças, uma por uma

### 4.1 Configuração — [config/env.js](../backend/src/config/env.js)

Lê as variáveis do `.env` (pelo `--env-file` no `package.json`) e dá valores padrão para o que faltar:

| Variável | Para quê | Padrão |
|---|---|---|
| `PORT` | porta da API | 3333 |
| `JWT_SECRET` | "carimbo" que assina os tokens | um texto de estudo (troque em produção!) |
| `DATABASE_URL` | endereço do PostgreSQL (Railway) | vazio = usa PGlite |
| `PGLITE_DIR` | pasta do banco embutido | `data/pglite` |
| `CORS_ORIGINS` | sites que podem chamar a API | localhost:5173 e 5174 |

Senhas e segredos ficam no `.env`, **nunca no código**: o código vai para o GitHub, o `.env` não (ele está no `.gitignore`).

### 4.2 Login — [modules/auth/auth.routes.js](../backend/src/modules/auth/auth.routes.js)

```
POST /api/auth/login   { "email": "admin@serraalta.com", "senha": "serra123" }
```

1. Busca o usuário pelo e-mail.
2. `bcrypt.compareSync(senha, usuario.senha_hash)`: compara a senha digitada com o **hash** guardado. O banco **nunca** guarda a senha em si. O hash é de mão única: dá para conferir uma senha, mas não dá para descobrir a senha a partir dele.
3. Se estiver certo, cria o token com `jwt.sign({ sub, nome, papel }, segredo, { expiresIn: '8h' })`.
4. A mensagem de erro é a mesma para "e-mail não existe" e "senha errada", para não revelar quais e-mails têm conta.
5. `limitarLogin` (rate limit): no máximo 10 tentativas a cada 15 minutos por IP. Isso atrapalha quem tenta adivinhar senhas.

**Dois tipos de login:** o painel (`usuarios`) e a área do candidato do site (`contas`) assinam o token com **segredos diferentes**. Por isso um token do site nunca abre o painel, mesmo que os ids coincidam.

### 4.3 Validação com Zod — [middlewares/validate.js](../backend/src/middlewares/validate.js)

Nunca confie no que chega de fora. Cada rota declara o formato esperado:

```js
const producaoSchema = z.object({
  data: dataISO,                                   // "2026-12-14"
  unidade_id: z.number().int().positive(),
  toneladas: z.number().nonnegative().max(200_000, 'Valor muito alto para um dia'),
})
router.post('/', validate({ body: producaoSchema }), async (req, res) => { ... })
```

Se algo não bate, a resposta é **400** com o motivo de cada campo:

```json
{ "erro": "Dados inválidos", "detalhes": { "toneladas": ["Valor muito alto para um dia"] } }
```

O painel usa esses `detalhes` para mostrar a mensagem embaixo do campo certo no formulário.

### 4.4 Erros — [utils/httpError.js](../backend/src/utils/httpError.js) e [middlewares/errorHandler.js](../backend/src/middlewares/errorHandler.js)

- Nas rotas: `throw new HttpError(status, 'mensagem')`.
- No `errorHandler`, tudo vira resposta JSON. Ele também traduz erros do PostgreSQL pelo **código**:

| Código do PostgreSQL | Significado | Resposta |
|---|---|---|
| `23505` | valor repetido em coluna `UNIQUE` (ex.: código de equipamento) | 409 |
| `23503` | chave estrangeira (ex.: unidade que não existe) | 409 |
| `23514` | regra `CHECK` violada (ex.: salário negativo) | 400 |
| qualquer outro | erro inesperado | 500 (e aparece no terminal) |

Os status que aparecem na API:

| Status | Quando |
|---|---|
| 200 | deu certo |
| 201 | deu certo e **criou** algo |
| 204 | deu certo e não tem nada para devolver (ex.: excluir) |
| 400 | dados inválidos |
| 401 | sem login |
| 403 | sem permissão |
| 404 | não encontrado |
| 409 | conflito (já existe) |
| 429 | tentativas demais (rate limit) |
| 500 | erro da API |

---

## 5. O banco de dados

### 5.1 PostgreSQL em dois sabores — [database/connection.js](../backend/src/database/connection.js)

```js
const driver = env.databaseUrl ? await abrirPostgres() : await abrirPglite()
```

| Onde | Qual | Por quê |
|---|---|---|
| Railway (produção) | **PostgreSQL de verdade**, pela biblioteca `pg` | é o banco "oficial", acessível pelo DBeaver |
| Seu computador | **PGlite**: PostgreSQL que roda dentro do Node | não precisa instalar nada; funciona sem internet |
| Testes (`npm test`) | **PGlite na memória** | cada teste começa do zero e não mexe em dados reais |

Os dois são PostgreSQL, então o SQL é **o mesmo** nos três lugares. O resto da API nem sabe qual está em uso.

### 5.2 As três funções que a API usa

```js
await db.get('SELECT * FROM vagas WHERE id = ?', 5)    // uma linha (ou undefined)
await db.all('SELECT * FROM vagas')                     // lista de linhas
await db.run('DELETE FROM vagas WHERE id = ?', 5)       // { changes: 1 }
```

- `changes` diz quantas linhas mudaram. `0` num `DELETE` significa "não existia", e aí a rota responde 404.
- Para saber o id de algo recém-criado: `INSERT ... RETURNING id`.

### 5.3 Por que `async` e `await`?

O banco do Railway está **em outro computador**, do outro lado da internet. Uma consulta leva milissegundos que, para o computador, são uma eternidade.

- Sem `await`, o código seguiria em frente **antes** da resposta chegar.
- Com `await`, a função **pausa ali** até o banco responder. Enquanto isso, o Node atende **outros pedidos**. Por isso uma API em Node aguenta muita gente ao mesmo tempo com um processo só.
- Toda função que usa `await` precisa ser `async`. Por isso as rotas são `async (req, res) => { ... }`.

**Erro clássico:** esquecer o `await`. Aí `db.get(...)` devolve uma *Promise* (uma "promessa de resultado"), e não a linha. O código vê um objeto em vez de `undefined` e segue como se tivesse encontrado algo.

### 5.4 Marcadores `?` e `:nome` — proteção contra SQL Injection

**Nunca** monte SQL colando texto do usuário:

```js
// ERRADO: se alguém mandar email = "x' OR '1'='1", a consulta devolve todo mundo
db.get(`SELECT * FROM usuarios WHERE email = '${email}'`)

// CERTO: o valor vai separado; o banco nunca o trata como comando
db.get('SELECT * FROM usuarios WHERE email = ?', email)
```

Dois jeitos de usar:

```js
db.get('... WHERE conta_id = ? AND vaga_id = ?', contaId, vagaId)      // "?" na ordem
db.run('UPDATE vagas SET titulo = :titulo WHERE id = :id', { titulo, id })  // ":nome" com objeto
```

O PostgreSQL, na verdade, usa `$1, $2...`. A função `paraPostgres` do `connection.js` faz a tradução. Tente ler esse trecho: ele percorre o SQL letra por letra, pula o que está entre aspas e troca cada marcador.

### 5.5 Transações: tudo ou nada

```js
await transaction(async () => {
  await db.run('DELETE FROM redefinicoes_senha WHERE tipo = ? AND dono_id = ?', tipo, dono.id)
  await db.run('INSERT INTO redefinicoes_senha (...) VALUES (...)', ...)
})
```

Se qualquer comando lá dentro falhar, **nenhum** vale (`ROLLBACK`). Se todos funcionarem, todos valem (`COMMIT`). É como uma transferência bancária: não pode sair o dinheiro de uma conta sem entrar na outra.

**`FOR UPDATE`:** em [senha/redefinicao.routes.js](../backend/src/modules/senha/redefinicao.routes.js), o `SELECT ... FOR UPDATE` **trava** a linha até a transação terminar. Se alguém clicar duas vezes no mesmo link de troca de senha, o segundo clique espera o primeiro terminar e então vê que o link já foi usado.

### 5.6 As tabelas — [database/schema.sql](../backend/src/database/schema.sql)

Roda toda vez que a API liga. O `CREATE TABLE IF NOT EXISTS` só cria o que ainda não existe. O que vale olhar com calma:

- `GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`: o banco numera o `id` sozinho (1, 2, 3...).
- `REFERENCES unidades(id) ON DELETE SET NULL`: **chave estrangeira**. Se a unidade for apagada, o campo vira vazio em vez de apontar para algo que não existe.
- `ON DELETE CASCADE` (em `candidaturas`): apagou a conta, as candidaturas dela vão junto. É o que a LGPD pede quando a pessoa exclui a conta.
- `CHECK (salario >= 0)`: o próprio banco recusa valores impossíveis. É uma segunda barreira, além do Zod.
- `UNIQUE (conta_id, vaga_id)`: não dá para se candidatar duas vezes à mesma vaga.
- As **funções de data** no topo (`agora_local()`, `hoje_local()`, `inicio_do_mes()`): o servidor do Railway funciona no horário UTC (3 horas à frente de Brasília). Essas funções devolvem a hora de Brasília.
- Datas guardadas como **texto** (`"2026-12-14"`): esse formato pode ser comparado e ordenado como texto, e o site e o painel já esperavam isso.

### 5.7 O repositório genérico — [utils/repository.js](../backend/src/utils/repository.js)

Inserir, editar e apagar é igual em quase toda tabela. Em vez de repetir o SQL, cada módulo cria o seu:

```js
const repo = createRepository('vagas', ['titulo', 'setor', 'unidade_id', ...])
await repo.insert(dados)     // INSERT ... RETURNING id
await repo.update(id, dados) // UPDATE ... WHERE id = :id
await repo.remove(id)        // DELETE ... WHERE id = ?
```

A lista de colunas é também uma **proteção**: só essas colunas são gravadas, mesmo que o pedido traga campos a mais.

### 5.8 Dados de exemplo — [database/seed.js](../backend/src/database/seed.js)

Gera 13 meses de produção, finanças, funcionários etc. Dois truques:

- **Gerador com semente** (`criarRandom(1998)`): os números parecem aleatórios, mas saem **sempre iguais**, então todo mundo vê os mesmos dados.
- **Inserção em lote** (`inserirVarios`): manda centenas de linhas num comando só. Com o banco do outro lado da internet, mandar uma linha por vez levaria minutos.

---

## 6. Anatomia de um módulo

Quase todo arquivo `*.routes.js` segue esta receita. Veja [modules/vagas/vagas.routes.js](../backend/src/modules/vagas/vagas.routes.js):

```js
const router = Router()
const repo = createRepository('vagas', [...colunas])        // 1. acesso à tabela
export const vagaSchema = z.object({ ... })                 // 2. formato esperado
const SELECT = `SELECT v.*, u.nome AS unidade_nome ...`     // 3. consulta com JOIN
const buscar = async (id) => { ... }                        // 4. busca ou 404

router.get('/', ...)            // listar          → 200
router.post('/', ...)           // criar           → 201
router.put('/:id', ...)         // editar tudo     → 200
router.patch('/:id/ativa', ...) // mudar uma coisa → 200
router.delete('/:id', ...)      // apagar          → 204

export default router                                       // 5. routes.js liga no endereço
```

| Método HTTP | Significado |
|---|---|
| `GET` | ler (nunca muda nada) |
| `POST` | criar |
| `PUT` | substituir o registro inteiro |
| `PATCH` | mudar só um pedaço |
| `DELETE` | apagar |

**JOIN:** `FROM vagas v LEFT JOIN unidades u ON u.id = v.unidade_id` junta cada vaga com a sua unidade para trazer o nome da cidade. O `LEFT` faz a vaga aparecer mesmo **sem** unidade, como o Programa Trainee.

---

## 7. Segurança: o que protege o quê

| Ameaça | Proteção | Onde |
|---|---|---|
| Vazamento de senhas | bcrypt (só o hash no banco) | auth, contas |
| Acesso sem login | JWT + `authenticate` | middlewares/auth.js |
| Funcionário vendo o que não deve | `authorize` + `PERMISSOES` | routes.js, shared |
| SQL Injection | marcadores `?` / `:nome` | connection.js |
| Dados malformados | Zod + `CHECK` no banco | validate.js, schema.sql |
| Adivinhar senhas | rate limit | auth, contas, senha |
| Robôs no formulário de contato | campo "honeypot" invisível (`site`) | publico.routes.js |
| Descobrir quem tem conta | mesma resposta para e-mail existente ou não | auth, senha |
| Link de troca de senha roubado do banco | só o hash do token é guardado; vale 30 min e uma vez | senha/redefinicao.routes.js |
| Currículo falso (vírus com extensão .pdf) | confere se o arquivo começa com `%PDF-` | contas.routes.js |
| Denúncia anônima rastreada | dados pessoais descartados; sem vínculo com a conta | denuncias.service.js |
| Ataques comuns no navegador | Helmet (cabeçalhos) e CORS | app.js |

---

## 8. Testes automáticos — [tests/api.test.js](../backend/tests/api.test.js)

```
npm test
```

São 30 testes que **usam a API de verdade** (pela biblioteca Supertest), num banco PGlite em memória. Cada teste é um "roteiro" com conferência no final:

```js
test('RH não acessa o financeiro', async () => {
  const res = await request(app).get('/api/lancamentos').set('Authorization', `Bearer ${tokenRh}`)
  assert.equal(res.status, 403)
})
```

Foi assim que a troca de SQLite para PostgreSQL ficou segura: os mesmos 30 testes passavam antes e continuaram passando depois. **Rode `npm test` sempre que mexer no backend.**

---

## 9. Exercícios para fixar

Faça na ordem. Teste cada um no Insomnia. Se travar, mostre ao Claude o que tentou.

1. **Ler.** Abra [modules/contatos/contatos.routes.js](../backend/src/modules/contatos/contatos.routes.js), o módulo mais curto. Para cada rota, escreva num papel: método, endereço completo (com `/api/contatos`), quem pode usar e quais status ela devolve.
2. **Seguir um erro.** No Insomnia, mande `GET /api/funcionarios/99999` como admin. Que status voltou? Ache no código a linha exata que gerou a mensagem.
3. **Rota nova (só leitura).** Em [modules/unidades/unidades.routes.js](../backend/src/modules/unidades/unidades.routes.js), crie `GET /api/unidades/:id` que devolve uma unidade ou 404. Dica: copie a ideia do `buscar` de outro módulo e use `validate({ params: idParams })`.
4. **SQL no DBeaver.** Abra um editor SQL na conexão do Railway e descubra quantos funcionários estão em cada setor:
   ```sql
   SELECT setor, COUNT(*) AS total FROM funcionarios GROUP BY setor ORDER BY total DESC;
   ```
   Depois compare com a tela de funcionários do painel.
5. **Teste novo.** Em `tests/api.test.js`, escreva um teste para a rota do exercício 3: uma unidade que existe (200) e uma que não existe (404). Rode `npm test`.
6. **Pensar.** Por que `authorize` fica na API, se o painel já esconde o menu? (Resposta na parte 3, passo 4.)

---

## 10. Glossário

| Termo | Explicação curta |
|---|---|
| **API** | Programa que recebe pedidos e devolve dados, sem tela própria |
| **Rota / endpoint** | Um endereço + método (ex.: `GET /api/vagas`) |
| **Requisição / resposta** | O pedido que chega / o que a API devolve |
| **JSON** | Formato de texto para dados: `{ "nome": "Ana" }` |
| **Middleware** | Função que roda antes da rota (porteiro) |
| **Express** | Biblioteca que organiza rotas e middlewares no Node |
| **JWT** | Token assinado que prova quem está logado |
| **Hash** | "Impressão digital" de mão única de um texto (senhas) |
| **Zod** | Biblioteca que confere o formato dos dados |
| **SQL** | Linguagem para conversar com o banco |
| **PostgreSQL** | O banco de dados usado (no Railway e, via PGlite, no computador) |
| **Chave estrangeira** | Coluna que aponta para o `id` de outra tabela |
| **Transação** | Conjunto de comandos que vale tudo ou nada |
| **Promise / async / await** | Jeito do JavaScript de esperar algo demorado sem travar |
| **Status HTTP** | Número que resume o resultado (200, 404...) |
| **CORS** | Regra do navegador sobre quais sites podem chamar a API |
| **Rate limit** | Limite de pedidos por tempo |
| **Seed** | Dados de exemplo colocados no banco |
| **Variável de ambiente** | Configuração de fora do código (arquivo `.env`) |
