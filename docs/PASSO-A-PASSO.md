# Passo a passo: da máquina local ao deploy

Roteiro de estudo da Serra Alta. Uma etapa por vez: só passe para a próxima quando a atual funcionar.

## A missão

- Foco principal na **API**
- Sistema **end to end** (site → API → banco → painel)
- Login com **JWT**
- Ferramentas: **Insomnia**, **DBeaver**, **GitHub Desktop**, **Vercel** (frontend), **Railway** (API e banco)
- **Deploy completo** e versionamento de verdade no GitHub

## O plano: um repositório, três deploys

O código fica num repositório só, e cada parte vai para uma plataforma.

| Parte | Vai para | Usado com |
|---|---|---|
| `backend/` (API + JWT) | Railway (serviço Node) | Insomnia testa as rotas |
| Banco de dados | Railway (PostgreSQL) | DBeaver conecta no banco online |
| `site-institucional/` | Vercel (projeto 1) | |
| `painel-gestao/` | Vercel (projeto 2) | |
| Repositório inteiro | GitHub (`Mineradora-teste`) | GitHub Desktop |

Neste projeto, "API" e "backend" são a mesma coisa: a pasta `backend/`.

## Checklist

- [x] **Etapa 1:** testar a API e o login (JWT) no Insomnia. Funcionaram: "A API está no ar?", "Login como admin", "Quem sou eu?", "Painel SEM token" (401), "Dashboard" (200), "Login como RH" (200) e "Listar despesas de 2026" com o RH (403, sem permissão).
- [x] **Etapa 1b:** primeiro commit bem feito no GitHub Desktop
- [x] **Etapa 2:** criar o banco PostgreSQL no Railway e conectar o DBeaver
- [x] **Etapa 3:** adaptar a API de SQLite para PostgreSQL (o Claude faz o código). A API roda no computador usando o banco do Railway, e os 72 funcionários aparecem no DBeaver.
- [x] **Etapa 4:** deploy da API no Railway e teste pelo Insomnia, no ambiente "Produção". A API está em https://mineradora-teste-production.up.railway.app/api, e o health, o login e o dashboard deram 200.
- [x] **Etapa 5:** deploy do site e do painel na Vercel (site: https://serra-alta-site.vercel.app · painel: https://serra-alta-painel.vercel.app)
- [x] **Etapa 6:** teste ponta a ponta: cadastro no site → aparece no painel → aparece no DBeaver (mensagem de contato e candidatura testadas em 2026-12-14)

---

## Etapa 1: testar a API e o login no Insomnia

### 1. Ligar a API

No terminal do VS Code (menu **Terminal → New Terminal**), dentro da pasta `Mineradora`, rode:

```
npm run dev:api
```

A API está no ar quando aparecer `API da Serra Alta rodando em http://localhost:3333/api`. **Deixe esse terminal aberto**: a API só responde enquanto ele estiver rodando.

### 2. Importar a coleção no Insomnia

1. Na tela inicial do Insomnia, clique em **Import**.
2. Escolha o arquivo `Desktop\Mineradora\insomnia\serra-alta-api.json`.
3. Abra a coleção **Serra Alta API**.

O endereço local da API (`http://localhost:3333/api`) já vem no ambiente padrão. Não precisa escolher nada.

### 3. Fazer as requisições na ordem das pastas

Clique na requisição e depois em **Send**.

| Pasta | O que fazer | O que deve acontecer |
|---|---|---|
| 1. Comece aqui | Rodar as 3 | A última dá **401**: o painel não aceita pedidos sem token |
| 2. Login do painel | "Login como admin" e depois "Quem sou eu?" | O login devolve um `token` (o JWT); o "Quem sou eu?" mostra o admin |
| 3. Painel | Rodar as requisições | Funcionam com o token do admin |
| 3. Painel | Fazer "Login como RH" e depois "Listar despesas" | Dá **403**: o RH está logado, mas não tem permissão para o financeiro |
| 4. Site público | "Login do candidato" e depois "Minha conta" | O candidato tem um token próprio, diferente do token do painel |

**Se o "Quem sou eu?" der 401 logo depois do login,** a sua versão do Insomnia não salvou o token sozinha. Para resolver:

1. Copie o valor do `token` da resposta do login, sem as aspas.
2. Abra os ambientes (**Manage Environments**).
3. Cole no campo `token` do ambiente padrão ("Base Environment").

**Se aparecer "Muitas tentativas de login",** é porque o login aceita só 10 tentativas a cada 15 minutos. Pare a API com `Ctrl+C` no terminal e ligue de novo.

**Se der erro de conexão (ECONNREFUSED),** a API não está ligada. Volte ao passo 1.

### Para entender o JWT

Copie o token e cole em **jwt.io**. Você vai ver o que tem dentro: o id, o nome, o papel (admin ou rh) e a validade (`exp`).

- **Qualquer pessoa consegue ler** o conteúdo de um token. Por isso nunca se coloca senha dentro dele.
- O que impede alguém de trocar `"rh"` por `"admin"` é a **assinatura**. Só a API sabe gerá-la, porque só ela conhece o `JWT_SECRET`.
- O token do candidato usa outra chave, então ele não funciona no painel, e o do painel não funciona na área do candidato.

---

## Etapa 1b: primeiro commit no GitHub Desktop

1. Abra o GitHub Desktop. À esquerda aparecem os arquivos novos: `insomnia/serra-alta-api.json` e este `docs/PASSO-A-PASSO.md`.
2. No campo **Summary**, embaixo à esquerda, escreva:
   `Adiciona coleção do Insomnia e roteiro de estudo`
3. Clique em **Commit to main**.
4. Clique em **Push origin**, no topo, para mandar o commit para o GitHub.

**Regra das mensagens de commit:** dizer *o que mudou*. "td" e "first commit" não ajudam ninguém daqui a um mês; "Adiciona login do candidato" ajuda.

---

## Etapa 3: a API passa a usar PostgreSQL

### O que mudou no código

- **Um banco só, em todo lugar: PostgreSQL.** O SQLite saiu.
  - **No seu computador e nos testes:** PGlite, um PostgreSQL que roda dentro do Node. Não precisa instalar nada; os dados ficam em `backend/data/pglite/`.
  - **No Railway:** o PostgreSQL de verdade. A API usa ele quando o `backend/.env` tem a linha `DATABASE_URL=...`.
- **Tudo ficou assíncrono.** O SQLite respondia na hora; o PostgreSQL responde pela rede. Por isso as rotas agora têm `async` e cada consulta tem `await` (ex.: `await db.get(...)`).
- **SQL que mudou de um banco para o outro:**

  | SQLite | PostgreSQL |
  |---|---|
  | `INTEGER PRIMARY KEY AUTOINCREMENT` | `INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY` |
  | `REAL` / `BLOB` | `DOUBLE PRECISION` / `BYTEA` |
  | `datetime('now', 'localtime')` | `agora_local()` (função criada no `schema.sql`) |
  | `strftime('%Y-%m', data)` | `substr(data, 1, 7)` |
  | `IFNULL(x, 0)` | `COALESCE(x, 0)` |
  | `SUM(status = 'parado')` | `COUNT(*) FILTER (WHERE status = 'parado')` |
  | `lastInsertRowid` | `INSERT ... RETURNING id` |
  | `LIKE` (ignora maiúsculas) | `ILIKE` |
  | `AS naoLidas` | `AS "naoLidas"` (sem aspas, o PostgreSQL deixa tudo minúsculo) |

### Como testar

1. **No computador (PGlite):** `npm run dev` e repita as requisições do Insomnia. Tudo deve funcionar igual a antes.
2. **No Railway:** no `backend/.env`, troque `# DATABASE_URL=` por `DATABASE_URL=` seguido da URL pública do banco
   (no Railway: Postgres → Variáveis → `DATABASE_PUBLIC_URL`). Rode `npm run dev` de novo: no terminal deve aparecer
   `Banco de dados: PostgreSQL (DATABASE_URL)`. Na primeira vez a API cria as tabelas e os dados de exemplo lá.
3. **No DBeaver:** clique com o botão direito na conexão do Railway → **Atualizar** (F5) e abra
   `railway → Esquemas → public → Tabelas`. As tabelas e os dados vão estar lá.

**Cuidado:** com `DATABASE_URL` preenchido, `npm run seed` apaga e recria os dados **do Railway**.

---

## Etapa 4: a API no ar, no Railway

### O que foi preparado no código

| Arquivo | Para quê |
|---|---|
| `railway.json` | Diz ao Railway como ligar a API (`npm start`) e onde conferir se ela está viva (`/api/health`) |
| `package.json` (raiz) | Comando `start` (liga só a API) e a versão mínima do Node (22.13) |
| `backend/src/app.js` | `trust proxy`: no Railway, o limite de tentativas de login passa a contar cada pessoa pelo IP verdadeiro |
| `backend/src/config/env.js` | No Railway, a API **não liga** sem `JWT_SECRET`. O segredo padrão está no GitHub e permitiria fabricar tokens |

### Variáveis do serviço da API no Railway

| Variável | Valor | Por quê |
|---|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | Referência ao banco pela **rede interna** do Railway (mais rápida, não passa pela internet) |
| `JWT_SECRET` | uma frase longa e aleatória | Assina os tokens de login. Gere com `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |

Dica: em vez de digitar a referência, use o link **"Trying to connect a database? Add Variable"** na aba Variables e escolha **DATABASE_URL** (não a `DATABASE_PUBLIC_URL`). Digitada errada, a referência não vira um endereço e a API cai com `ENOTFOUND base`. Também desligue o tradutor do navegador no Railway: ele traduz até o nome das variáveis na tela.

O `PORT` o Railway define sozinho. `CORS_ORIGINS`, `SITE_URL` e `PAINEL_URL` entram na Etapa 5, quando o site e o painel tiverem endereço na Vercel.

### Como conferir

1. No navegador: `https://SEU-ENDERECO.up.railway.app/api/health` deve mostrar `{"status":"ok", ...}`.
2. No Insomnia: troque o ambiente para **Produção (Railway)**, coloque o endereço no `base_url` e repita as requisições da Etapa 1.

---

## Etapa 5: o site e o painel no ar, na Vercel

### O que foi preparado no código

| Arquivo | Para quê |
|---|---|
| `site-institucional/src/lib/api.js` e `painel-gestao/src/lib/api.js` | Leem o endereço da API de `VITE_API_URL`. Sem ela (no computador), continuam usando `/api` pelo proxy do Vite |
| `site-institucional/vercel.json` e `painel-gestao/vercel.json` | Fazem a Vercel entregar o `index.html` em qualquer endereço. Sem isso, abrir `/carreiras` direto ou apertar F5 dá erro 404 |

São **dois projetos** na Vercel, ligados ao **mesmo repositório** do GitHub. Cada um usa uma pasta diferente.

### 1. Criar o projeto do site

1. Entre em vercel.com com a conta do GitHub e clique em **Add New… → Project**.
2. Escolha o repositório **Mineradora-teste** e clique em **Import**.
3. Em **Root Directory**, clique em **Edit** e escolha `site-institucional`.
4. **Framework Preset** deve aparecer como **Vite** (se não aparecer, escolha à mão).
5. Abra **Environment Variables** e adicione:

   | Nome | Valor |
   |---|---|
   | `VITE_API_URL` | `https://mineradora-teste-production.up.railway.app/api` |

6. Clique em **Deploy** e anote o endereço que aparecer (algo como `https://mineradora-teste-xxxx.vercel.app`).

### 2. Criar o projeto do painel

Repita o passo 1, com duas diferenças:

- **Root Directory:** `painel-gestao`
- **Environment Variables:** a mesma `VITE_API_URL`, e mais `VITE_SITE_URL` com o endereço do site (passo 1.6).

Anote o endereço do painel.

### 3. Ligar o site ao painel

No projeto do **site** na Vercel: **Settings → Environment Variables**, adicione `VITE_PAINEL_URL` com o endereço do painel. Depois vá em **Deployments**, clique nos três pontinhos do último deploy e em **Redeploy**.

Variáveis com `VITE_` são gravadas no site **na hora do build**. Mudou uma delas? Precisa de **Redeploy**.

### 4. Avisar a API (no Railway)

No serviço **Mineradora-teste** do Railway, aba **Variables** (com o tradutor desligado), adicione:

| Variável | Valor | Por quê |
|---|---|---|
| `CORS_ORIGINS` | `https://ENDERECO-DO-SITE,https://ENDERECO-DO-PAINEL` | Só esses dois sites podem chamar a API pelo navegador. Separe com vírgula, **sem espaço** e **sem `/` no final** |
| `SITE_URL` | endereço do site | Monta o link do e-mail "esqueci minha senha" da área do candidato |
| `PAINEL_URL` | endereço do painel | Monta o link do e-mail "esqueci minha senha" do painel |

O Railway reinicia a API sozinho depois de salvar.

### 5. Trocar as senhas de demonstração

A senha `serra123` está no README, que é público. Com `DATABASE_URL` do Railway no `backend/.env`, rode na pasta do projeto:

```
npm run trocar-senhas
```

Ele troca a senha de cada usuário do painel e de cada conta do site que ainda usa `serra123` por uma senha aleatória, e mostra as novas **uma vez só**. Guarde-as num lugar seguro (não no GitHub). Rodar de novo não muda nada.

**Cuidado:** `npm run seed` com `DATABASE_URL` do Railway recria tudo com `serra123`. Se fizer isso, rode `npm run trocar-senhas` de novo.

### Como conferir

1. Abra o endereço do site: a página inicial e as vagas carregam.
2. Abra o painel e faça login. O painel mostra os dados que estão no Railway.
3. Se aparecer "Não foi possível conectar" ou "Servidor fora do ar": aperte **F12 → Console**. Uma mensagem com **CORS** quer dizer que o `CORS_ORIGINS` no Railway está diferente do endereço da Vercel (confira `https`, vírgula e a barra no final).

---

## Quando voltar

Abra este arquivo e diga ao Claude **em que passo travou** e **qual mensagem apareceu**. Um print ajuda muito.

Logins de demonstração (senha `serra123` em todos):

- **Painel:** admin@serraalta.com, rh@serraalta.com, financeiro@serraalta.com, operacoes@serraalta.com
- **Site, área do candidato:** candidato@exemplo.com
