import mysql from 'mysql2/promise';

let pool = null;

export function getPool() {
  if (!pool) {
    const config = {
      host: process.env.TIDB_HOST,
      port: parseInt(process.env.TIDB_PORT) || 4000,
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    };

    // Add SSL configuration for TiDB Cloud
    if (process.env.TIDB_SSL_CA) {
      config.ssl = {
        ca: process.env.TIDB_SSL_CA,
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
      };
    } else {
      config.ssl = {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
      };
    }

    pool = mysql.createPool(config);
  }
  return pool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const [results] = await pool.execute(sql, params);
  return results;
}

export default { getPool, query };
