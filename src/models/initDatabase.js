// Script de inicialização do banco de dados
// Lê o arquivo schema.sql e executa contra o PostgreSQL para criar as tabelas
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function init() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  try {
    console.log('Executando script de criação das tabelas...');
    await pool.query(sql);
    console.log('Banco de dados inicializado com sucesso!');
  } catch (err) {
    console.error('Falha ao inicializar o banco de dados:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

init();
