// Controller de autenticação: recebe req/res e delega para o service.
const authService = require('../services/authService');
const AppError = require('../utils/AppError');

async function register(req, res) {
  try {
    const { nome, email, dataNascimento, senha, confirmacaoSenha } = req.body || {};
    const usuario = await authService.register({
      nome,
      email,
      dataNascimento,
      senha,
      confirmacaoSenha,
    });
    return res.status(201).json(usuario);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em /auth/register:', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function login(req, res) {
  try {
    const { email, senha } = req.body || {};
    const usuario = await authService.login({ email, senha });
    return res.status(200).json(usuario);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em /auth/login:', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

async function resetPassword(req, res) {
  try {
    const { id, novaSenha } = req.body || {};
    const resultado = await authService.resetPassword({ id, novaSenha });
    return res.status(200).json(resultado);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ erro: err.message });
    }
    console.error('Erro em /auth/reset-password:', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

module.exports = {
  register,
  login,
  resetPassword,
};
