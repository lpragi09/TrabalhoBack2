-- =====================================================================
-- Dump / Schema do Banco de Dados - Campo Minado
-- Banco: PostgreSQL
-- =====================================================================

-- Criação do tipo ENUM para o status do jogo (se ainda não existir)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'game_status') THEN
    CREATE TYPE game_status AS ENUM ('ANDAMENTO', 'FINALIZADO', 'PERDIDO');
  END IF;
END$$;

-- =====================================================================
-- Tabela: users
-- IDs gerados automaticamente pelo banco via SERIAL
-- =====================================================================
CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(120)  NOT NULL,
  email           VARCHAR(160)  NOT NULL UNIQUE,
  data_nascimento DATE          NOT NULL,
  senha_hash      VARCHAR(255)  NOT NULL,
  saldo           NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  criado_em       TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- Tabela: games
-- Possui FK para users com ON DELETE CASCADE conforme regra de negócio.
-- Tabuleiro armazenado como JSONB (mais performático que JSON puro).
-- =====================================================================
CREATE TABLE IF NOT EXISTS games (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status                 game_status   NOT NULL DEFAULT 'ANDAMENTO',
  valor_aposta           NUMERIC(10,2) NOT NULL CHECK (valor_aposta > 0),
  diamantes_encontrados  INTEGER       NOT NULL DEFAULT 0,
  tabuleiro              JSONB         NOT NULL,
  data_criacao           TIMESTAMP     NOT NULL DEFAULT NOW(),
  data_finalizacao       TIMESTAMP,
  valor_ganho            NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- Índices úteis para as consultas do dashboard
CREATE INDEX IF NOT EXISTS idx_games_user_id ON games(user_id);
CREATE INDEX IF NOT EXISTS idx_games_status  ON games(status);
