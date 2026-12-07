-- =====================================================================
--  Esquema do banco da Serra Alta Mineração (SQLite)
--  Executado sempre que a API sobe: "IF NOT EXISTS" evita recriar tabelas.
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,
  papel       TEXT NOT NULL CHECK (papel IN ('admin', 'rh', 'financeiro', 'operacoes')),
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS unidades (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  nome                TEXT NOT NULL,
  cidade              TEXT NOT NULL,
  uf                  TEXT NOT NULL,
  minerio             TEXT NOT NULL CHECK (minerio IN ('ferro', 'cobre', 'ouro')),
  tipo_lavra          TEXT NOT NULL,
  inicio_operacao     INTEGER,
  capacidade_anual_t  INTEGER,
  descricao           TEXT
);

CREATE TABLE IF NOT EXISTS funcionarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  matricula   TEXT NOT NULL UNIQUE,
  nome        TEXT NOT NULL,
  email       TEXT,
  cargo       TEXT NOT NULL,
  setor       TEXT NOT NULL,
  unidade_id  INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  salario     REAL NOT NULL CHECK (salario >= 0),
  admissao    TEXT NOT NULL,
  turno       TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'ferias', 'afastado', 'desligado')),
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lancamentos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo        TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  descricao   TEXT NOT NULL,
  categoria   TEXT NOT NULL,
  valor       REAL NOT NULL CHECK (valor > 0),
  data        TEXT NOT NULL,
  unidade_id  INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  criado_por  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lancamentos_data ON lancamentos (data);

CREATE TABLE IF NOT EXISTS producao (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  data        TEXT NOT NULL,
  unidade_id  INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  toneladas   REAL NOT NULL CHECK (toneladas >= 0),
  teor        REAL,
  observacao  TEXT,
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_producao_data ON producao (data);

CREATE TABLE IF NOT EXISTS equipamentos (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo              TEXT NOT NULL UNIQUE,
  nome                TEXT NOT NULL,
  tipo                TEXT NOT NULL,
  fabricante          TEXT,
  ano                 INTEGER,
  unidade_id          INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  status              TEXT NOT NULL DEFAULT 'operando' CHECK (status IN ('operando', 'manutencao', 'parado')),
  horimetro           REAL NOT NULL DEFAULT 0,
  ultima_manutencao   TEXT,
  proxima_manutencao  TEXT,
  criado_em           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vagas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo         TEXT NOT NULL,
  setor          TEXT NOT NULL,
  unidade_id     INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  tipo_contrato  TEXT NOT NULL,
  descricao      TEXT NOT NULL,
  requisitos     TEXT,              -- um requisito por linha
  escolaridade   TEXT,              -- nível mínimo (ver ESCOLARIDADES em shared)
  experiencia    TEXT,              -- ex.: "2 anos com escavadeiras"
  quantidade     INTEGER NOT NULL DEFAULT 1, -- quantas pessoas serão contratadas
  ativa          INTEGER NOT NULL DEFAULT 1,
  criada_em      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Contas do site (candidatos e visitantes). Separadas de "usuarios", que são do painel.
CREATE TABLE IF NOT EXISTS contas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nome           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  senha_hash     TEXT NOT NULL,
  telefone       TEXT,
  cidade         TEXT,
  uf             TEXT,
  escolaridade   TEXT,
  formacao       TEXT,              -- curso / instituição
  area_interesse TEXT,
  linkedin       TEXT,
  resumo         TEXT,              -- "sobre mim" / experiência
  criado_em      TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  atualizado_em  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Um currículo (PDF) por conta, guardado dentro do próprio banco
CREATE TABLE IF NOT EXISTS curriculos (
  conta_id       INTEGER PRIMARY KEY REFERENCES contas(id) ON DELETE CASCADE,
  nome_arquivo   TEXT NOT NULL,
  tamanho        INTEGER NOT NULL,
  dados          BLOB NOT NULL,
  enviado_em     TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS candidaturas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  conta_id       INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  vaga_id        INTEGER NOT NULL REFERENCES vagas(id) ON DELETE CASCADE,
  mensagem       TEXT,
  status         TEXT NOT NULL DEFAULT 'enviada'
                 CHECK (status IN ('enviada', 'em_analise', 'entrevista', 'aprovada', 'nao_selecionada')),
  criado_em      TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  atualizado_em  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  UNIQUE (conta_id, vaga_id)         -- não dá para se candidatar duas vezes à mesma vaga
);

-- Canal de denúncias: se "anonimo" = 1, nome/email/telefone ficam sempre NULL
CREATE TABLE IF NOT EXISTS denuncias (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  protocolo      TEXT NOT NULL UNIQUE,
  categoria      TEXT NOT NULL,
  unidade_id     INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  data_ocorrido  TEXT,
  descricao      TEXT NOT NULL,
  anonimo        INTEGER NOT NULL DEFAULT 1,
  nome           TEXT,
  email          TEXT,
  telefone       TEXT,
  conta_id       INTEGER REFERENCES contas(id) ON DELETE SET NULL, -- só em denúncias identificadas feitas com login
  status         TEXT NOT NULL DEFAULT 'recebida' CHECK (status IN ('recebida', 'em_analise', 'concluida', 'arquivada')),
  resposta       TEXT,
  criado_em      TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  atualizado_em  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS contatos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT NOT NULL,
  email      TEXT NOT NULL,
  telefone   TEXT,
  assunto    TEXT NOT NULL,
  mensagem   TEXT NOT NULL,
  vaga_id    INTEGER REFERENCES vagas(id) ON DELETE SET NULL,
  lido       INTEGER NOT NULL DEFAULT 0,
  criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Pedidos de "Esqueceu a senha?" (painel e site). O link enviado por e-mail leva um código
-- secreto; aqui fica só o HASH dele, então quem vê o banco não consegue usar o link.
CREATE TABLE IF NOT EXISTS redefinicoes_senha (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo         TEXT NOT NULL CHECK (tipo IN ('usuario', 'conta')), -- usuario = painel, conta = site
  dono_id      INTEGER NOT NULL,  -- id em "usuarios" ou em "contas", conforme o tipo
  token_hash   TEXT NOT NULL UNIQUE,
  expira_em    TEXT NOT NULL,     -- data/hora ISO (UTC)
  usado_em     TEXT,              -- preenchido quando o link é usado: cada link vale uma vez só
  criado_em    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_redefinicoes_dono ON redefinicoes_senha (tipo, dono_id);
