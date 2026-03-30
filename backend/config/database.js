const mysql = require('mysql2/promise');
require('dotenv').config();

const isRailway = !!process.env.MYSQLHOST;

const dbConfig = isRailway
  ? {
      host: process.env.MYSQLHOST,
      port: parseInt(process.env.MYSQLPORT || '3306'),
      database: process.env.MYSQLDATABASE,
      user: process.env.MYSQLUSER,
      password: process.env.MYSQLPASSWORD,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      database: process.env.DB_NAME || 'nexamed',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    };

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '-05:00', // Colombia UTC-5
});

const testConnection = async () => {
  try {
    const conn = await pool.getConnection();
    console.log('✅ Conexion MySQL establecida:', dbConfig.host);
    conn.release();
  } catch (err) {
    console.error('❌ Error conectando MySQL:', err.message);
    process.exit(1);
  }
};

module.exports = { pool, testConnection };
