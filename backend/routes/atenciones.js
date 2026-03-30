const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/atencionesController');
const { authenticate } = require('../middlewares/auth');

router.use(authenticate);
router.post('/clasificar', ctrl.clasificarPreview);
router.post('/', ctrl.registrar);
router.get('/', ctrl.list);

module.exports = router;
