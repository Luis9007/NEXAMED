const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

router.post('/login', auth.login);
router.get('/me', authenticate, auth.me);
router.put('/change-password', authenticate, auth.changePassword);

module.exports = router;
