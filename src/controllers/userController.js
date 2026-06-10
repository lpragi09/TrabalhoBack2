// Controller de usuários: recebe req/res e delega para o service.
const userService = require('../services/userService');
const AppError = require('../utils/AppError');

async function findById(req, res) {
  try {
    const { id } = req.params;
    const usuario = await userService.findById(Number(id));
    return res.status(200).json(usuario);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em GET /users/:id', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function dashboard(req, res) {
  try {
    // userId opcional via query (?userId=1) para suportar dashboard por usuário
    const { userId } = req.query;
    const data = await userService.dashboard(userId ? Number(userId) : null);
    return res.status(200).json(data);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em GET /users/dashboard', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function atualizarSaldo(req, res) {
  try {
    const { id } = req.params;
    const { saldo } = req.body || {};
    const atualizado = await userService.atualizarSaldo(Number(id), saldo);
    return res.status(200).json(atualizado);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    // O CHECK do banco também impede saldo negativo; tratamos de forma amigável.
    if (err.code === '23514') {
      return res.status(400).json({ erro: 'Saldo não pode ficar negativo.' });
    }
    console.error('Erro em PUT /users/:id', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function excluir(req, res) {
  try {
    const { id } = req.params;
    await userService.excluir(Number(id));
    return res.status(204).send();
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em DELETE /users/:id', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

module.exports = {
  findById,
  dashboard,
  atualizarSaldo,
  excluir,
};
