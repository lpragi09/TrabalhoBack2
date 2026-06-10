// Service do jogo: contém a lógica central do Campo Minado.
const gameRepository = require('../repositories/gameRepository');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const { normalizarValorMonetario, validarObrigatorio } = require('../utils/validators');

// Configurações do tabuleiro (proporção justa conforme especificação)
const TAMANHO = 5;             // tabuleiro 5x5 = 25 células
const QTD_BOMBAS = 5;          // 5 bombas
const QTD_DIAMANTES = 20;      // 20 diamantes (totaliza 25)
const MULTIPLICADOR = 0.33;    // premio = aposta * (1 + qtdDiamantes * 0.33)

// Gera um tabuleiro 5x5 com 5 bombas e 20 diamantes distribuídos aleatoriamente.
// Cada célula é um objeto: { tipo: 'BOMBA' | 'DIAMANTE', revelado: false }.
function gerarTabuleiro() {
  const total = TAMANHO * TAMANHO;
  // Cria lista com todas as células planejadas
  const celulas = [];
  for (let i = 0; i < QTD_BOMBAS; i += 1) celulas.push('BOMBA');
  for (let i = 0; i < QTD_DIAMANTES; i += 1) celulas.push('DIAMANTE');
  // Garantia: se houver desbalanceamento, preenche o restante com diamantes
  while (celulas.length < total) celulas.push('DIAMANTE');

  // Embaralhamento Fisher-Yates
  for (let i = celulas.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [celulas[i], celulas[j]] = [celulas[j], celulas[i]];
  }

  // Monta matriz 5x5
  const tabuleiro = [];
  let idx = 0;
  for (let linha = 0; linha < TAMANHO; linha += 1) {
    const linhaAtual = [];
    for (let coluna = 0; coluna < TAMANHO; coluna += 1) {
      linhaAtual.push({ tipo: celulas[idx], revelado: false });
      idx += 1;
    }
    tabuleiro.push(linhaAtual);
  }
  return tabuleiro;
}

// Cálculo do prêmio: premio = valorApostado * (1 + (quantidadeDiamantes * 0.33))
function calcularPremio(valorAposta, diamantes) {
  const valor = Number(valorAposta) * (1 + diamantes * MULTIPLICADOR);
  return Math.round(valor * 100) / 100;
}

async function start({ idUser, valorAposta }) {
  validarObrigatorio(idUser, 'idUser');
  validarObrigatorio(valorAposta, 'valorAposta');

  const aposta = normalizarValorMonetario(valorAposta, 'valorAposta');
  if (aposta <= 0) {
    throw new AppError('O valor da aposta deve ser maior que zero.', 400);
  }

  const usuario = await userRepository.findById(idUser);
  if (!usuario) {
    throw new AppError('Usuário não encontrado.', 404);
  }

  // Regra: não pode iniciar se já houver jogo em ANDAMENTO
  const emAndamento = await gameRepository.findEmAndamentoByUser(idUser);
  if (emAndamento) {
    throw new AppError('Já existe um jogo em andamento para este usuário.', 409);
  }

  // Regra: saldo precisa cobrir a aposta
  if (Number(usuario.saldo) < aposta) {
    throw new AppError('Saldo insuficiente para realizar a aposta.', 400);
  }

  // Debita a aposta do saldo (valor negativo somado)
  const saldoAtualizado = await userRepository.adicionarSaldo(idUser, -aposta);
  if (!saldoAtualizado) {
    throw new AppError('Falha ao debitar o saldo do usuário.', 500);
  }

  // Gera tabuleiro e persiste
  const tabuleiro = gerarTabuleiro();
  const jogo = await gameRepository.create({
    userId: idUser,
    valorAposta: aposta,
    tabuleiro,
  });

  // Importante: não retornar o tabuleiro para o front
  return { gameId: jogo.id };
}

async function reveal({ gameId, linha, coluna }) {
  validarObrigatorio(gameId, 'gameId');
  validarObrigatorio(linha, 'linha');
  validarObrigatorio(coluna, 'coluna');

  const i = Number(linha);
  const j = Number(coluna);

  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || i >= TAMANHO || j < 0 || j >= TAMANHO) {
    throw new AppError(`Linha/coluna inválidas. Devem estar entre 0 e ${TAMANHO - 1}.`, 400);
  }

  const jogo = await gameRepository.findById(gameId);
  if (!jogo) {
    throw new AppError('Jogo não encontrado.', 404);
  }

  if (jogo.status !== 'ANDAMENTO') {
    throw new AppError('Este jogo já foi encerrado.', 400);
  }

  // O tabuleiro já vem como objeto JS pois é JSONB
  const tabuleiro = jogo.tabuleiro;
  const celula = tabuleiro[i][j];

  if (celula.revelado) {
    throw new AppError('Esta posição já foi revelada.', 400);
  }

  celula.revelado = true;

  // Caso seja bomba: jogo perdido
  if (celula.tipo === 'BOMBA') {
    await gameRepository.marcarComoPerdido(gameId, tabuleiro);
    return {
      gameId: jogo.id,
      status: 'PERDIDO',
      resultado: 'BOMBA',
      diamantesEncontrados: jogo.diamantes_encontrados,
      premio: 0,
    };
  }

  // Caso seja diamante: atualiza progresso e calcula prêmio acumulado
  const novosDiamantes = Number(jogo.diamantes_encontrados) + 1;
  await gameRepository.atualizarTabuleiroEDiamantes(gameId, tabuleiro, novosDiamantes);
  const premio = calcularPremio(jogo.valor_aposta, novosDiamantes);

  return {
    gameId: jogo.id,
    status: 'ANDAMENTO',
    resultado: 'DIAMANTE',
    diamantesEncontrados: novosDiamantes,
    premio,
  };
}

async function cashout({ gameId }) {
  validarObrigatorio(gameId, 'gameId');

  const jogo = await gameRepository.findById(gameId);
  if (!jogo) {
    throw new AppError('Jogo não encontrado.', 404);
  }

  if (jogo.status !== 'ANDAMENTO') {
    throw new AppError('Este jogo já foi encerrado, não é possível realizar cashout.', 400);
  }

  if (Number(jogo.diamantes_encontrados) === 0) {
    // Se quiser bloquear cashout sem diamantes, ative a regra abaixo.
    // Mantemos liberado, devolvendo a própria aposta (multiplicador zero).
    // throw new AppError('Não é possível realizar cashout sem nenhum diamante revelado.', 400);
  }

  const premio = calcularPremio(jogo.valor_aposta, jogo.diamantes_encontrados);

  // Credita o prêmio no saldo do usuário
  const saldoAtualizado = await userRepository.adicionarSaldo(jogo.user_id, premio);
  if (!saldoAtualizado) {
    throw new AppError('Falha ao creditar o prêmio.', 500);
  }

  // Marca o jogo como FINALIZADO
  const finalizado = await gameRepository.marcarComoFinalizado(gameId, premio);

  return {
    gameId: finalizado.id,
    status: finalizado.status,
    valorAposta: Number(finalizado.valor_aposta),
    diamantesEncontrados: Number(finalizado.diamantes_encontrados),
    premio,
    saldoAtual: Number(saldoAtualizado.saldo),
  };
}

module.exports = {
  start,
  reveal,
  cashout,
  // Exportações úteis para testes
  gerarTabuleiro,
  calcularPremio,
};
