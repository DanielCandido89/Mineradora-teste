# Serra Alta Mineração — projeto de estudo

Mineradora **fictícia** com três aplicações que conversam entre si:

| Pasta | O que é | Endereço local |
|---|---|---|
| `site-institucional/` | Site público da empresa (apresentação, operações, segurança do trabalho, parceiros, vagas, contato, canal de denúncias) + **área do candidato** com login | http://localhost:5173 |
| `painel-gestao/` | Painel interno com login: finanças, produção, frota, funcionários, vagas, candidaturas, mensagens, denúncias | http://localhost:5174 |
| `backend/` | API REST + banco de dados PostgreSQL usada pelos dois | http://localhost:3333/api |
| `shared/` | Constantes usadas pelos três (setores, categorias, permissões...) | — |
| `docs/` | Guias de estudo: [como funciona a API](docs/COMO-FUNCIONA-A-API.md) e [passo a passo do deploy](docs/PASSO-A-PASSO.md) | — |
| `insomnia/` | Coleção de requisições para testar a API no Insomnia | — |

## No ar

| O quê | Endereço | Onde roda |
|---|---|---|
| Site | https://serra-alta-site.vercel.app | Vercel |
| Painel | https://serra-alta-painel.vercel.app | Vercel |
| API | https://mineradora-teste-production.up.railway.app/api | Railway (com o banco PostgreSQL) |

## Como rodar

Pré-requisito: **Node.js 22.13 ou superior**. Não precisa instalar banco de dados.

```bash
npm install      # instala tudo (uma vez só)
npm run dev      # sobe API + painel + site juntos
```

O banco é **PostgreSQL**:

- **Sem configurar nada**, a API usa o [PGlite](https://pglite.dev), um PostgreSQL que roda dentro do próprio Node.
  Na primeira execução ele é criado em `backend/data/pglite/` com 13 meses de dados de exemplo.
- **Com `DATABASE_URL` no `backend/.env`**, a API usa esse PostgreSQL (por exemplo, o do Railway).

### Contas do painel (senha de todas no computador: `serra123`)

> A senha `serra123` só vale no banco local, criado pelo `npm run seed`.
> No banco do Railway (site no ar) as senhas foram trocadas com `npm run trocar-senhas` e não ficam no repositório.

| E-mail | Perfil | Vê |
|---|---|---|
| admin@serraalta.com | Administrador | tudo (inclusive denúncias e usuários, que só o admin vê) |
| gerente@serraalta.com | Gerente | todos os módulos, menos denúncias e usuários |
| financeiro@serraalta.com | Financeiro | visão geral, financeiro |
| operacoes@serraalta.com | Operações | visão geral, produção, equipamentos |
| rh@serraalta.com | RH | visão geral, funcionários, vagas, candidaturas, mensagens |

### Conta de exemplo na área do candidato (site)

`candidato@exemplo.com` / `serra123`: já tem currículo, candidaturas em andamento e uma denúncia no histórico.
Qualquer pessoa também pode criar a própria conta em http://localhost:5173/entrar.

### Outros comandos

```bash
npm run seed     # apaga o banco e recria os dados de exemplo (cuidado se o DATABASE_URL estiver preenchido!)
npm test         # testes automatizados da API (sempre num banco temporário, na memória)
npm run build    # gera a versão de produção do painel e do site
npm run dev:api  # sobe só a API (também: dev:painel, dev:site)
npm run trocar-senhas  # troca as senhas das contas de demonstração no banco do DATABASE_URL
```

## Como as partes se ligam

```
 site-institucional ──GET /api/public/vagas──────────┐
   (React)          ──POST /api/public/contato──┐    │
                    ─POST /api/public/denuncias─┤    │
                                                ▼    ▼
                                          backend (Express) ── PostgreSQL
                                                ▲
 painel-gestao ──login (JWT)── /api/... ────────┘
   (React)
```

- Uma vaga criada ou fechada no painel aparece ou some do site.
- O formulário de contato do site vira uma mensagem no painel (módulo Mensagens).
- O canal de denúncias gera um protocolo (ex.: `SA-7KQ2-M9XH`). A denúncia aparece no painel (só para o admin), que muda o status e escreve uma resposta; quem denunciou consulta o andamento no site com o protocolo. Denúncia anônima não guarda nome, e-mail nem telefone.
- Protocolo de exemplo para testar a consulta: `SA-DEMO-2026` (em análise, já com resposta).
- **Área do candidato** (`/minha-area` no site): a pessoa cria uma conta, envia o currículo em PDF, vê as vagas com escolaridade
  mínima, experiência e requisitos (com aviso se o perfil dela atende), se candidata e acompanha o status
  (Enviada → Em análise → Entrevista → Resultado). O RH muda o status e baixa o currículo no módulo **Candidaturas** do painel.
- Denúncias **identificadas** feitas com login aparecem em "Minhas denúncias". As **anônimas** nunca são ligadas à conta.
- As contas do site usam outra chave de token: um login do site não abre o painel, e vice-versa.
- **Usuários do painel** (só o admin): cria o login com nome, e-mail e perfil, e a pessoa recebe um convite por e-mail
  para criar a própria senha. Quem sai é desativado (não apagado) e perde o acesso na hora, mesmo se estiver logado.
- **Atividades** (só o admin): histórico de quem fez o quê no painel e quando (entradas, cadastros, edições,
  exclusões, mudanças de status). Filtra por pessoa, módulo e período, e exporta em CSV. Das denúncias, guarda só o
  protocolo e o status, nunca o conteúdo.
- **Relatórios**: relatório mensal em PDF (gerado na API com o pdfkit), com Financeiro e Produção: números do mês,
  comparação com o mês anterior, gráficos dos últimos 6 meses e tabelas por unidade e categoria. Cada perfil recebe só
  as seções que pode ver (o Financeiro não vê produção, Operações não vê dinheiro, o RH não tem relatório).
- Cada perfil só recebe da API os dados que tem permissão para ver.

## Tecnologias

**Backend:** Node.js · Express 5 · PostgreSQL (`pg` no Railway, PGlite no computador e nos testes) · JWT (login) · bcrypt (senhas) · Zod (validação) · Helmet + rate limit (segurança) · `node:test` + Supertest (testes)

**Frontends:** React 19 · Vite · Tailwind CSS 4 · React Router · TanStack Query (cache de dados, só no painel) · Recharts (gráficos) · Lucide (ícones)

**Organização:** monorepo com npm workspaces.

## Estrutura de pastas

```
backend/src/
  config/        variáveis de ambiente
  database/      schema.sql, conexão, seed (dados de exemplo)
  middlewares/   autenticação, permissões, validação, tratamento de erros
  modules/       um diretório por assunto: rotas + validação
    auth/ dashboard/ financeiro/ funcionarios/ producao/
    equipamentos/ vagas/ contatos/ denuncias/ unidades/ publico/
    contas/        área do candidato (cadastro, login, perfil, currículo, candidaturas)
    candidaturas/  gestão das candidaturas no painel (RH)
  utils/         CSV, datas, PDF, repositório genérico, erros HTTP
backend/tests/   testes da API

painel-gestao/src/
  components/    ui/ (botões, tabela, modal...), charts/, forms/, layout/
  context/       AuthContext (sessão do usuário)
  hooks/         useRecurso (buscar/salvar/excluir com React Query)
  lib/           cliente da API, formatação de números e datas, status
  pages/         uma tela por arquivo

site-institucional/
  imagens-originais/  fotos originais em JPG (referência)
site-institucional/src/
  assets/imagens/ fotos otimizadas em WebP (usadas pelo site)
  components/    cabeçalho, rodapé, blocos reutilizáveis
  data/          textos institucionais (segurança, parceiros...) e imagens.js (fotos + textos alternativos)
  context/       ContaContext (sessão da área do candidato)
  lib/           cliente da API, monogramas dos parceiros, regras de candidatura
  hooks/         useApi, useContador (números animados), useRevelar (animação ao rolar)
  pages/         Home, Sobre, Operações, Segurança, Sustentabilidade, Parceiros,
                 Carreiras, Contato, CanalDenuncias, Entrar
  pages/minha-area/  MinhaArea (abas), Resumo, Perfil (currículo), Vagas, Denuncias
```

## Configuração

Copie `backend/.env.example` para `backend/.env` para mudar a porta, o segredo do JWT ou o banco de dados.
Em produção, **troque o `JWT_SECRET`**.
