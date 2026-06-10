# Campo Minado API

Trabalho final da disciplina de Back-end. API REST do jogo Campo Minado feita em Node.js, Express e PostgreSQL.

A ideia é simular um cassino simplificado: o jogador deposita saldo, aposta um valor, abre células de um tabuleiro 5x5 e escolhe entre arriscar mais um clique ou retirar o prêmio acumulado.

---

## Tecnologias

- Node.js 24.15.0
- Express 4
- PostgreSQL (pacote `pg`)
- bcryptjs (hash de senha)
- cors e dotenv
- nodemon (apenas em desenvolvimento)

---

## Organização do projeto

Optei por uma arquitetura em camadas, separando bem as responsabilidades para facilitar a manutenção:

```
src/
├── config/         conexão com o banco (pool do pg)
├── models/         scripts SQL de criação das tabelas
├── repositories/   acesso ao banco (queries)
├── services/       regras de negócio e validações
├── controllers/    recebem a requisição HTTP e chamam o service
├── routes/         mapeamento dos endpoints
├── utils/          validadores e classe de erro
├── app.js          configuração do Express
└── server.js       inicialização do servidor
```

A regra é simples: controller não fala com o banco, service não conhece `req/res` e repository não tem regra de negócio.

---

## Pré-requisitos

- Node.js 24.15.0 (ou superior)
- PostgreSQL 14+ instalado e rodando
- npm

---

## Instalação

1. Entre na pasta do projeto:

```bash
cd "Trabalho Back2"
```

2. Instale as dependências:

```bash
npm install
```

3. Configure o arquivo `.env` (já existe um `.env.example` como referência):

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=campo_minado

BCRYPT_SALT_ROUNDS=10
```

4. Crie o banco no PostgreSQL:

```sql
CREATE DATABASE campo_minado;
```

5. Rode o script que cria as tabelas:

```bash
npm run db:init
```

6. Suba a API:

```bash
npm run dev     # com hot reload
# ou
npm start
```

A API fica disponível em `http://localhost:3000`. Existe também um endpoint `GET /health` para conferir se está no ar.

---

## Dump do banco de dados

Conteúdo completo do schema (também disponível em `src/models/schema.sql`):

```sql
-- Tipo ENUM para o status do jogo
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'game_status') THEN
    CREATE TYPE game_status AS ENUM ('ANDAMENTO', 'FINALIZADO', 'PERDIDO');
  END IF;
END$$;

-- Tabela de usuários
CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(120)  NOT NULL,
  email           VARCHAR(160)  NOT NULL UNIQUE,
  data_nascimento DATE          NOT NULL,
  senha_hash      VARCHAR(255)  NOT NULL,
  saldo           NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  criado_em       TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Tabela de jogos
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

CREATE INDEX IF NOT EXISTS idx_games_user_id ON games(user_id);
CREATE INDEX IF NOT EXISTS idx_games_status  ON games(status);
```

Detalhes importantes da modelagem:

- O `id` em ambas as tabelas é `SERIAL`, ou seja, gerado automaticamente pelo banco.
- O `CHECK (saldo >= 0)` em `users` impede saldo negativo no nível do banco, funcionando como uma segunda camada de proteção.
- A FK `games.user_id` usa `ON DELETE CASCADE`, então apagar um usuário apaga os jogos dele.
- O tabuleiro é armazenado em `JSONB` para permitir consultas e ser mais leve que JSON puro.

---

## Endpoints da API

Base: `http://localhost:3000`

### Autenticação

#### POST /auth/register

Cadastra um novo usuário.

Corpo da requisição:

```json
{
  "nome": "João Silva",
  "email": "joao@email.com",
  "dataNascimento": "1995-06-20",
  "senha": "Senha@123",
  "confirmacaoSenha": "Senha@123"
}
```

Regras aplicadas:

- A senha precisa ter no mínimo 8 caracteres, com pelo menos uma letra maiúscula, um número e um caractere especial.
- `senha` e `confirmacaoSenha` precisam ser iguais.
- O e-mail é único na base.
- A senha é salva como hash (bcrypt), nunca em texto puro.

Resposta `201 Created`:

```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "dataNascimento": "1995-06-20",
  "saldo": 0
}
```

---

#### POST /auth/login

Autentica o usuário com e-mail e senha.

Corpo:

```json
{
  "email": "joao@email.com",
  "senha": "Senha@123"
}
```

Resposta `200 OK`:

```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "dataNascimento": "1995-06-20"
}
```

Quando o e-mail ou a senha estão errados, a API responde `401` com uma mensagem genérica para não dar pistas sobre quais e-mails existem na base.

---

#### PATCH /auth/reset-password

Troca a senha do usuário.

Corpo:

```json
{
  "id": 1,
  "novaSenha": "NovaSenha@456"
}
```

Regras:

- A nova senha precisa atender às mesmas exigências do cadastro.
- Não pode ser igual à senha atual.

Resposta `200 OK`:

```json
{ "mensagem": "Senha atualizada com sucesso." }
```

---

### Usuários

#### GET /users/{id}

Retorna os dados básicos do usuário.

Resposta `200 OK`:

```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "saldo": 150.5
}
```

---

#### GET /users/dashboard

Retorna estatísticas agregadas. Aceita um `userId` opcional via query string para filtrar pelos jogos de um usuário específico. Sem ele, traz os números totais da base.

Exemplos:

```
GET /users/dashboard
GET /users/dashboard?userId=1
```

Resposta `200 OK`:

```json
{
  "totalJogos": 12,
  "vitorias": 8,
  "derrotas": 4,
  "valorGanho": 540.7,
  "valorPerdido": 120
}
```

Todos os números são calculados direto no PostgreSQL com `COUNT(*)` e `SUM(...)` usando `FILTER`, evitando trazer dados em excesso para a aplicação.

---

#### PUT /users/{id}

Soma o valor enviado ao saldo atual do usuário. Aceita valores positivos (depósito) e negativos (saque).

Corpo:

```json
{ "saldo": 50.75 }
```

Regras:

- O valor é arredondado para duas casas decimais.
- O saldo final não pode ficar negativo (validado no service e também pelo `CHECK` do banco).

Resposta `200 OK`:

```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "saldo": 201.25
}
```

---

#### DELETE /users/{id}

Exclui o usuário. Como a FK em `games` usa `ON DELETE CASCADE`, todos os jogos do usuário também são removidos.

Resposta `204 No Content`.

---

### Jogos

#### POST /games/start

Inicia uma nova partida.

Corpo:

```json
{
  "idUser": 1,
  "valorAposta": 50
}
```

O que acontece nessa rota:

- Verifica se o usuário existe.
- Verifica se ele já tem algum jogo em andamento. Se tiver, a partida não começa.
- Confere se o saldo cobre a aposta.
- Debita o valor da aposta.
- Gera um tabuleiro 5x5 com 5 bombas e 20 diamantes em posições aleatórias.
- Salva o tabuleiro no banco (campo `JSONB`).

O tabuleiro **não é retornado para o front**, justamente para o jogador não conseguir "ver" onde estão as bombas. Tudo permanece no servidor.

Resposta `201 Created`:

```json
{ "gameId": 10 }
```

---

#### POST /games/{gameId}/reveal

Revela uma célula do tabuleiro.

Corpo:

```json
{ "linha": 2, "coluna": 3 }
```

Regras:

- `linha` e `coluna` precisam estar entre 0 e 4.
- Uma célula já revelada não pode ser revelada de novo.
- Se a célula for uma bomba, o jogo é marcado como `PERDIDO` e o prêmio retornado é `0`.
- Se for um diamante, o contador de `diamantes_encontrados` é incrementado e o prêmio acumulado é recalculado.

Fórmula do prêmio:

```
premio = valorApostado * (1 + (quantidadeDiamantes * 0.33))
```

Resposta quando o jogador revela um diamante (`200 OK`):

```json
{
  "gameId": 10,
  "status": "ANDAMENTO",
  "resultado": "DIAMANTE",
  "diamantesEncontrados": 3,
  "premio": 99.5
}
```

Resposta quando revela uma bomba (`200 OK`):

```json
{
  "gameId": 10,
  "status": "PERDIDO",
  "resultado": "BOMBA",
  "diamantesEncontrados": 3,
  "premio": 0
}
```

---

#### POST /games/{gameId}/cashout

Encerra a partida e credita o prêmio no saldo do usuário. O status do jogo passa para `FINALIZADO`.

Resposta `200 OK`:

```json
{
  "gameId": 10,
  "status": "FINALIZADO",
  "valorAposta": 50,
  "diamantesEncontrados": 3,
  "premio": 99.5,
  "saldoAtual": 199.5
}
```

---

## Status HTTP usados

| Código | Quando é retornado                                    |
|--------|-------------------------------------------------------|
| 200    | Operação executada com sucesso                        |
| 201    | Recurso criado (cadastro, novo jogo)                  |
| 204    | Sucesso sem corpo (exclusão)                          |
| 400    | Dados inválidos ou regra de negócio violada           |
| 401    | E-mail ou senha incorretos                            |
| 404    | Recurso não encontrado                                |
| 409    | Conflito (e-mail já cadastrado, jogo em andamento)    |
| 500    | Erro inesperado no servidor                           |

Todos os controllers usam `try/catch` para impedir que a aplicação caia em caso de exceção. Além disso, há um middleware global de erro no Express como rede de segurança.

---

## Scripts disponíveis

| Comando            | O que faz                                 |
|--------------------|-------------------------------------------|
| `npm install`      | Instala as dependências                   |
| `npm run db:init`  | Cria as tabelas no PostgreSQL             |
| `npm run dev`      | Sobe a API em modo desenvolvimento        |
| `npm start`        | Sobe a API em modo produção               |

---

## Observações finais

- O foco foi entregar uma API com responsabilidades bem separadas, tratamento de erro consistente e regras de negócio bem definidas tanto na aplicação quanto no banco.
- As senhas nunca são armazenadas em texto puro.
- O tabuleiro fica sempre no servidor, evitando trapaça pelo cliente.
- O saldo do usuário tem proteção dupla contra valores negativos.
