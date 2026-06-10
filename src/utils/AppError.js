// Classe de erro customizada para tratar erros de regra de negócio
// com um status HTTP semântico associado.
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
