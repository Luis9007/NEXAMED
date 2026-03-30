require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { testConnection } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 4000;

// ============================================================
// Seguridad y Middleware
// ============================================================
app.use(helmet({ contentSecurityPolicy: false })); // CSP desactivado para servir el frontend
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Rate limiting solo para API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Demasiadas solicitudes, intente mas tarde' },
});
app.use('/api/', limiter);

// ============================================================
// Rutas API
// ============================================================
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/pacientes',  require('./routes/pacientes'));
app.use('/api/atenciones', require('./routes/atenciones'));
app.use('/api/dashboard',  require('./routes/dashboard'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ============================================================
// Servir Frontend — el backend entrega el HTML directamente
// ============================================================
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Cualquier ruta que no sea /api/* entrega el index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ============================================================
// Iniciar servidor
// ============================================================
const start = async () => {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`\n🏥 NEXAMED corriendo en http://localhost:${PORT}`);
    console.log(`   Abre http://localhost:${PORT} en tu navegador\n`);
  });
};

start();
module.exports = app;
