// Configuração principal da aplicação Express
const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();

// Middlewares globais
app.use(cors());
app.use(express.json());

// Roteamento principal
app.use(routes);

// Handler de 404 para rotas inexistentes
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

// Handler global de erros (rede de segurança)
// Mesmo com try/catch nos controllers, este middleware protege contra erros não previstos.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

module.exports = app;
