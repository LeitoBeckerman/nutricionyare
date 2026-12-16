require('dotenv').config();
const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: {
    ca: fs.readFileSync(process.env.DB_SSL_CA || './global-bundle.pem', 'utf8'),
    rejectUnauthorized: true,
  },
});

(async () => {
  try {
    const res = await pool.query('SELECT * FROM profesionales LIMIT 10;');
    console.table(res.rows);
  } catch (err) {
    console.error('Error en SELECT:', err);
  } finally {
    await pool.end();
  }
})();