// Agregador de rotas da aplicação
const { Router } = require('express');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const gameRoutes = require('./gameRoutes');

const router = Router();

// Página inicial da API com a lista de endpoints disponíveis
router.get('/', (req, res) => {
  res.status(200).json({
    api: 'Campo Minado API',
    versao: '1.0.0',
    status: 'online',
    endpoints: {
      auth: {
        'POST   /auth/register':       'Cadastra um novo usuário',
        'POST   /auth/login':          'Autentica o usuário',
        'PATCH  /auth/reset-password': 'Atualiza a senha do usuário',
      },
      users: {
        'GET    /users/dashboard': 'Estatísticas (totais ou ?userId=)',
        'GET    /users/:id':       'Dados do usuário',
        'PUT    /users/:id':       'Atualiza saldo do usuário',
        'DELETE /users/:id':       'Exclui o usuário e seus jogos',
      },
      games: {
        'POST /games/start':            'Inicia uma nova partida',
        'POST /games/:gameId/reveal':   'Revela uma célula do tabuleiro',
        'POST /games/:gameId/cashout':  'Encerra a partida e credita o prêmio',
      },
      utilitarios: {
        'GET /health': 'Verifica se a API está no ar',
      },
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/games', gameRoutes);

// Rota de saúde da API (útil para deploy / monitoramento)
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
