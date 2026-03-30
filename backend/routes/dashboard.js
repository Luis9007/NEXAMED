const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/dashboardController');
const { authenticate, requireRole } = require('../middlewares/auth');

router.use(authenticate);
router.get('/stats', ctrl.getDashboard);
router.get('/inventario', ctrl.getInventario);
router.get('/movimientos', ctrl.getMovimientos);
router.put('/inventario/stock', requireRole('administrador', 'enfermero'), ctrl.updateStock);

module.exports = router;
