// Service de autenticação: regras de cadastro, login e reset de senha.
// Toda a lógica de negócio fica isolada aqui (controllers apenas orquestram).
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const {
  validarSenhaForte,
  validarEmail,
  validarObrigatorio,
  validarDataNascimento,
} = require('../utils/validators');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

async function register({ nome, email, dataNascimento, senha, confirmacaoSenha }) {
  // Validações de obrigatoriedade
  validarObrigatorio(nome, 'nome');
  validarObrigatorio(email, 'email');
  validarObrigatorio(dataNascimento, 'dataNascimento');
  validarObrigatorio(senha, 'senha');
  validarObrigatorio(confirmacaoSenha, 'confirmacaoSenha');

  validarEmail(email);
  validarDataNascimento(dataNascimento);

  // Senha forte conforme requisito
  validarSenhaForte(senha, 'senha');

  // Senhas devem ser idênticas
  if (senha !== confirmacaoSenha) {
    throw new AppError('A senha e a confirmação de senha não conferem.', 400);
  }

  // E-mail único
  const existente = await userRepository.findByEmail(email);
  if (existente) {
    throw new AppError('Já existe um usuário cadastrado com este e-mail.', 409);
  }

  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);

  const usuario = await userRepository.create({
    nome,
    email,
    dataNascimento,
    senhaHash,
  });

  // Nunca retornamos o hash da senha
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    dataNascimento: usuario.data_nascimento,
    saldo: Number(usuario.saldo),
  };
}

async function login({ email, senha }) {
  validarObrigatorio(email, 'email');
  validarObrigatorio(senha, 'senha');

  const usuario = await userRepository.findByEmail(email);
  if (!usuario) {
    // Mensagem genérica para não expor existência de e-mail
    throw new AppError('E-mail ou senha inválidos.', 401);
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw new AppError('E-mail ou senha inválidos.', 401);
  }

  // Retorno conforme documento: nome, email e data de nascimento
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    dataNascimento: usuario.data_nascimento,
  };
}

async function resetPassword({ id, novaSenha }) {
  validarObrigatorio(id, 'id');
  validarObrigatorio(novaSenha, 'novaSenha');

  validarSenhaForte(novaSenha, 'novaSenha');

  const usuario = await userRepository.findByIdWithHash(id);
  if (!usuario) {
    throw new AppError('Usuário não encontrado.', 404);
  }

  // A nova senha não pode ser igual à atual
  const igualAAtual = await bcrypt.compare(novaSenha, usuario.senha_hash);
  if (igualAAtual) {
    throw new AppError('A nova senha não pode ser igual à senha atual.', 400);
  }

  const novoHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
  await userRepository.updateSenha(id, novoHash);

  return { mensagem: 'Senha atualizada com sucesso.' };
}

module.exports = {
  register,
  login,
  resetPassword,
};
