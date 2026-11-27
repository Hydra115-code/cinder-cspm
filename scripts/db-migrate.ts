import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('DATABASE_URL es obligatorio para ejecutar las migraciones.');

const migrationsUrl = new URL('../server/persistence/migrations/', import.meta.url);
const migrationFiles = (await readdir(migrationsUrl))
  .filter((fileName) => /^\d{3}_[a-z0-9_]+\.sql$/.test(fileName))
  .sort();
if (migrationFiles.length === 0) throw new Error('No se encontraron migraciones de PostgreSQL.');
const pool = new Pool({
  connectionString,
  ssl: process.env.DATABASE_SSL === 'require' ? { rejectUnauthorized: true } : undefined,
});

try {
  for (const fileName of migrationFiles) {
    const sql = await readFile(new URL(fileName, migrationsUrl), 'utf8');
    await pool.query(sql);
    console.log(`Migración ${fileName} aplicada correctamente.`);
  }
} finally {
  await pool.end();
}
