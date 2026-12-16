require('dotenv').config();
const fs = require('fs');
const { Client } = require('pg');

(async () => {
  const client = new Client({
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

  await client.connect();

  await client.query(fs.readFileSync('./schema.sql', 'utf8'));

  const res = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
  );
  console.log('Tablas creadas:', res.rows.map(r => r.table_name));

  await client.end();
})().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});