// Funções utilitárias de validação reutilizáveis em vários services
const AppError = require('./AppError');

// Regex de senha: mínimo 8 caracteres, ao menos 1 maiúscula, 1 número e 1 caractere especial
const SENHA_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?`~]).{8,}$/;

// Regex simples e seguro para validar e-mail
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarSenhaForte(senha, campo = 'senha') {
  if (typeof senha !== 'string' || !SENHA_REGEX.test(senha)) {
    throw new AppError(
      `O campo ${campo} deve ter no mínimo 8 caracteres, com pelo menos 1 letra maiúscula, 1 número e 1 caractere especial.`,
      400,
    );
  }
}

function validarEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    throw new AppError('E-mail inválido.', 400);
  }
}

function validarObrigatorio(valor, campo) {
  if (valor === undefined || valor === null || valor === '') {
    throw new AppError(`O campo ${campo} é obrigatório.`, 400);
  }
}

function validarDataNascimento(data) {
  // Aceita string no formato YYYY-MM-DD ou ISO
  const parsed = new Date(data);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Data de nascimento inválida. Use o formato YYYY-MM-DD.', 400);
  }
  if (parsed > new Date()) {
    throw new AppError('Data de nascimento não pode ser no futuro.', 400);
  }
}

// Valida e arredonda um valor monetário para 2 casas decimais
function normalizarValorMonetario(valor, campo = 'valor') {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    throw new AppError(`O campo ${campo} deve ser numérico.`, 400);
  }
  // Arredonda comercialmente para 2 casas decimais
  return Math.round(numero * 100) / 100;
}

module.exports = {
  SENHA_REGEX,
  EMAIL_REGEX,
  validarSenhaForte,
  validarEmail,
  validarObrigatorio,
  validarDataNascimento,
  normalizarValorMonetario,
};
