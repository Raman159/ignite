import mysql from 'mysql2/promise';
import { config } from './env.js';
export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100
});
pool.on('connection', connection => {
  connection.query("SET time_zone = '+00:00'", err => {
    if (err) connection.destroy();
  });
});
export const rows = async (sql, args = [], db = pool) => (await db.execute(sql, args))[0];
export const one = async (sql, args = [], db = pool) => (await rows(sql, args, db))[0];
export async function transaction(fn) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const value = await fn(c);
    await c.commit();
    return value;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
