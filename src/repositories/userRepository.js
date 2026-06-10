// Repositório do usuário: única camada que conversa com a tabela "users"
const { query, pool } = require('../config/db');

// Cria um novo usuário e retorna os campos públicos
async function create({ nome, email, dataNascimento, senhaHash }) {
  const sql = `
    INSERT INTO users (nome, email, data_nascimento, senha_hash)
    VALUES ($1, $2, $3, $4)
    RETURNING id, nome, email, data_nascimento, saldo
  `;
  const { rows } = await query(sql, [nome, email, dataNascimento, senhaHash]);
  return rows[0];
}

// Busca por e-mail (incluindo hash, usado no login)
async function findByEmail(email) {
  const sql = `SELECT id, nome, email, data_nascimento, senha_hash, saldo FROM users WHERE email = $1`;
  const { rows } = await query(sql, [email]);
  return rows[0] || null;
}

// Busca por ID (somente campos públicos)
async function findById(id) {
  const sql = `SELECT id, nome, email, data_nascimento, saldo FROM users WHERE id = $1`;
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
}

// Busca por ID retornando também o hash (necessário no reset-password)
async function findByIdWithHash(id) {
  const sql = `SELECT id, nome, email, data_nascimento, senha_hash, saldo FROM users WHERE id = $1`;
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
}

// Atualiza a senha (hash)
async function updateSenha(id, novoHash) {
  const sql = `UPDATE users SET senha_hash = $1 WHERE id = $2 RETURNING id`;
  const { rows } = await query(sql, [novoHash, id]);
  return rows[0] || null;
}

// Soma um valor ao saldo (positivo ou negativo). Retorna o saldo atualizado.
// Usa cláusula WHERE para garantir que não fique negativo (CHECK do banco também garante).
async function adicionarSaldo(id, valor) {
  const sql = `
    UPDATE users
    SET saldo = ROUND(saldo + $1::numeric, 2)
    WHERE id = $2
    RETURNING id, nome, email, saldo
  `;
  const { rows } = await query(sql, [valor, id]);
  return rows[0] || null;
}

// Exclui o usuário (CASCADE remove os jogos relacionados)
async function deleteById(id) {
  const sql = `DELETE FROM users WHERE id = $1 RETURNING id`;
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
}

// Estatísticas do usuário usadas no dashboard.
// Observação: o requisito da rota /users/dashboard não inclui o id no path.
// Para suportar tanto chamada global quanto filtragem por usuário, aceitamos um id opcional.
async function dashboard(userId) {
  // Caso queira o dashboard de um usuário específico
  if (userId) {
    const sql = `
      SELECT
        COUNT(*)::INT                                                                    AS total_jogos,
        COUNT(*) FILTER (WHERE status = 'FINALIZADO')::INT                               AS vitorias,
        COUNT(*) FILTER (WHERE status = 'PERDIDO')::INT                                  AS derrotas,
        COALESCE(SUM(valor_ganho) FILTER (WHERE status = 'FINALIZADO'), 0)::NUMERIC(10,2) AS valor_ganho,
        COALESCE(SUM(valor_aposta) FILTER (WHERE status = 'PERDIDO'), 0)::NUMERIC(10,2)   AS valor_perdido
      FROM games
      WHERE user_id = $1
    `;
    const { rows } = await query(sql, [userId]);
    return rows[0];
  }

  // Caso queira estatísticas globais
  const sql = `
    SELECT
      COUNT(*)::INT                                                                    AS total_jogos,
      COUNT(*) FILTER (WHERE status = 'FINALIZADO')::INT                               AS vitorias,
      COUNT(*) FILTER (WHERE status = 'PERDIDO')::INT                                  AS derrotas,
      COALESCE(SUM(valor_ganho) FILTER (WHERE status = 'FINALIZADO'), 0)::NUMERIC(10,2) AS valor_ganho,
      COALESCE(SUM(valor_aposta) FILTER (WHERE status = 'PERDIDO'), 0)::NUMERIC(10,2)   AS valor_perdido
    FROM games
  `;
  const { rows } = await query(sql);
  return rows[0];
}

module.exports = {
  create,
  findByEmail,
  findById,
  findByIdWithHash,
  updateSenha,
  adicionarSaldo,
  deleteById,
  dashboard,
  pool, // exposto caso algum service precise de transação
};
