// Repositório do jogo: única camada que conversa com a tabela "games"
const { query, pool } = require('../config/db');

// Cria um novo jogo e retorna o registro
async function create({ userId, valorAposta, tabuleiro }) {
  const sql = `
    INSERT INTO games (user_id, status, valor_aposta, diamantes_encontrados, tabuleiro)
    VALUES ($1, 'ANDAMENTO', $2, 0, $3::jsonb)
    RETURNING id, user_id, status, valor_aposta, diamantes_encontrados, data_criacao
  `;
  const { rows } = await query(sql, [userId, valorAposta, JSON.stringify(tabuleiro)]);
  return rows[0];
}

// Busca um jogo pelo id (com tabuleiro completo)
async function findById(id) {
  const sql = `
    SELECT id, user_id, status, valor_aposta, diamantes_encontrados,
           tabuleiro, data_criacao, data_finalizacao, valor_ganho
    FROM games
    WHERE id = $1
  `;
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
}

// Verifica se o usuário possui algum jogo em ANDAMENTO
async function findEmAndamentoByUser(userId) {
  const sql = `
    SELECT id FROM games
    WHERE user_id = $1 AND status = 'ANDAMENTO'
    LIMIT 1
  `;
  const { rows } = await query(sql, [userId]);
  return rows[0] || null;
}

// Atualiza o tabuleiro (após revelar uma célula) e a contagem de diamantes
async function atualizarTabuleiroEDiamantes(gameId, tabuleiro, diamantes) {
  const sql = `
    UPDATE games
    SET tabuleiro = $1::jsonb,
        diamantes_encontrados = $2
    WHERE id = $3
    RETURNING id, status, diamantes_encontrados, valor_aposta
  `;
  const { rows } = await query(sql, [JSON.stringify(tabuleiro), diamantes, gameId]);
  return rows[0] || null;
}

// Marca o jogo como PERDIDO
async function marcarComoPerdido(gameId, tabuleiro) {
  const sql = `
    UPDATE games
    SET status = 'PERDIDO',
        tabuleiro = $1::jsonb,
        data_finalizacao = NOW(),
        valor_ganho = 0
    WHERE id = $2
    RETURNING id, status, valor_aposta, diamantes_encontrados
  `;
  const { rows } = await query(sql, [JSON.stringify(tabuleiro), gameId]);
  return rows[0] || null;
}

// Marca o jogo como FINALIZADO (cashout) registrando o valor ganho
async function marcarComoFinalizado(gameId, valorGanho) {
  const sql = `
    UPDATE games
    SET status = 'FINALIZADO',
        data_finalizacao = NOW(),
        valor_ganho = $1
    WHERE id = $2
    RETURNING id, status, valor_aposta, diamantes_encontrados, valor_ganho
  `;
  const { rows } = await query(sql, [valorGanho, gameId]);
  return rows[0] || null;
}

module.exports = {
  create,
  findById,
  findEmAndamentoByUser,
  atualizarTabuleiroEDiamantes,
  marcarComoPerdido,
  marcarComoFinalizado,
  pool,
};
