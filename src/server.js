// Ponto de entrada da aplicação. Inicia o servidor HTTP.
require('dotenv').config();
const app = require('./app');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API Campo Minado rodando em http://localhost:${PORT}`);
});

// Protege contra crashes assíncronos não tratados.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
