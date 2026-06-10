// Rotas de usuários
const { Router } = require('express');
const userController = require('../controllers/userController');

const router = Router();

// Importante: /dashboard precisa vir ANTES de /:id para não ser interceptada
router.get('/dashboard', userController.dashboard);
router.get('/:id', userController.findById);
router.put('/:id', userController.atualizarSaldo);
router.delete('/:id', userController.excluir);

module.exports = router;
