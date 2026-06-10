// Service de usuários: dashboard, busca, atualização de saldo e exclusão.
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const { normalizarValorMonetario, validarObrigatorio } = require('../utils/validators');

async function findById(id) {
  validarObrigatorio(id, 'id');
  const usuario = await userRepository.findById(id);
  if (!usuario) {
    throw new AppError('Usuário não encontrado.', 404);
  }
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    saldo: Number(usuario.saldo),
  };
}

async function dashboard(userId) {
  // userId é opcional (rota /users/dashboard).
  // Se for informado via query, traz apenas do usuário; caso contrário, traz global.
  let stats;
  if (userId) {
    const usuario = await userRepository.findById(userId);
    if (!usuario) {
      throw new AppError('Usuário não encontrado.', 404);
    }
    stats = await userRepository.dashboard(userId);
  } else {
    stats = await userRepository.dashboard();
  }

  return {
    totalJogos: Number(stats.total_jogos),
    vitorias: Number(stats.vitorias),
    derrotas: Number(stats.derrotas),
    valorGanho: Number(stats.valor_ganho),
    valorPerdido: Number(stats.valor_perdido),
  };
}

async function atualizarSaldo(id, saldo) {
  validarObrigatorio(id, 'id');
  validarObrigatorio(saldo, 'saldo');

  const valor = normalizarValorMonetario(saldo, 'saldo');

  // Regra de negócio: o valor a somar não pode resultar em saldo negativo.
  // O constraint do banco também impede; aqui antecipamos com uma mensagem amigável.
  const usuario = await userRepository.findById(id);
  if (!usuario) {
    throw new AppError('Usuário não encontrado.', 404);
  }

  const novoSaldoEstimado = Math.round((Number(usuario.saldo) + valor) * 100) / 100;
  if (novoSaldoEstimado < 0) {
    throw new AppError('Saldo não pode ficar negativo.', 400);
  }

  const atualizado = await userRepository.adicionarSaldo(id, valor);
  return {
    id: atualizado.id,
    nome: atualizado.nome,
    email: atualizado.email,
    saldo: Number(atualizado.saldo),
  };
}

async function excluir(id) {
  validarObrigatorio(id, 'id');
  const excluido = await userRepository.deleteById(id);
  if (!excluido) {
    throw new AppError('Usuário não encontrado.', 404);
  }
  return { id: excluido.id };
}

module.exports = {
  findById,
  dashboard,
  atualizarSaldo,
  excluir,
};
