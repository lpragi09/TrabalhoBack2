// Rotas do jogo
const { Router } = require('express');
const gameController = require('../controllers/gameController');

const router = Router();

router.post('/start', gameController.start);
router.post('/:gameId/reveal', gameController.reveal);
router.post('/:gameId/cashout', gameController.cashout);

module.exports = router;
