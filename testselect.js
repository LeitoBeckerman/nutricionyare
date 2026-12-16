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
    // 1. Obtener todas las tablas del esquema público ordenadas alfabéticamente
    const tablesRes = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    const tables = tablesRes.rows.map((r) => r.table_name);
    console.log(`\nTablas encontradas (${tables.length}):`, tables.join(', '));

    // 2. Ejecutar un SELECT * por cada tabla
    for (const table of tables) {
      console.log(`\n==================== TABLA: ${table} ====================`);
      const rowsRes = await pool.query(`SELECT * FROM "${table}";`);
      console.log(`Total de filas: ${rowsRes.rowCount}`);

      if (rowsRes.rows.length > 0) {
        // Si querés ocultar hashes de contraseña al imprimir, podés limpiar passwordHash/password_hash aquí
        const sanitizedRows = rowsRes.rows.map(({ passwordHash, password_hash, ...rest }) => rest);
        console.table(sanitizedRows);
      } else {
        console.log('(Sin registros)');
      }
    }
  } catch (err) {
    console.error('Error al consultar la base:', err);
  } finally {
    await pool.end();
  }
})();
