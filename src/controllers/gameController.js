// Controller de jogos: recebe req/res e delega para o service.
const gameService = require('../services/gameService');
const AppError = require('../utils/AppError');

async function start(req, res) {
  try {
    const { idUser, valorAposta } = req.body || {};
    const resultado = await gameService.start({ idUser, valorAposta });
    return res.status(201).json(resultado);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em POST /games/start', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function reveal(req, res) {
  try {
    const { gameId } = req.params;
    const { linha, coluna } = req.body || {};
    const resultado = await gameService.reveal({
      gameId: Number(gameId),
      linha,
      coluna,
    });
    return res.status(200).json(resultado);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em POST /games/:gameId/reveal', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function cashout(req, res) {
  try {
    const { gameId } = req.params;
    const resultado = await gameService.cashout({ gameId: Number(gameId) });
    return res.status(200).json(resultado);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em POST /games/:gameId/cashout', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

module.exports = {
  start,
  reveal,
  cashout,
};
