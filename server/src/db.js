import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'evoting_db',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: false,
  charset: 'utf8mb4',
});

/** Ambil koneksi dari pool (untuk transaksi). */
export async function getConnection() {
  return pool.getConnection();
}

export async function ensureCandidateVoterLink() {
  const [columns] = await pool.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'candidates' AND COLUMN_NAME = 'pemilih_id'`
  );
  if (!columns.length) {
    await pool.execute('ALTER TABLE candidates ADD COLUMN pemilih_id INT NULL');
  }

  const [indexes] = await pool.execute(
    `SELECT INDEX_NAME FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'candidates'
       AND INDEX_NAME = 'uq_candidates_pemilih_id'`
  );
  if (!indexes.length) {
    await pool.execute('ALTER TABLE candidates ADD UNIQUE INDEX uq_candidates_pemilih_id (pemilih_id)');
  }

  const [constraints] = await pool.execute(
    `SELECT CONSTRAINT_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'candidates'
       AND CONSTRAINT_NAME = 'fk_candidates_pemilih'`
  );
  if (!constraints.length) {
    await pool.execute(
      `ALTER TABLE candidates ADD CONSTRAINT fk_candidates_pemilih
       FOREIGN KEY (pemilih_id) REFERENCES voters (id) ON DELETE SET NULL`
    );
  }
}
