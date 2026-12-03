import { Router } from 'express';
import { pool } from '../db.js';
import { participation } from '../utils/helpers.js';

const router = Router();

/** Status pemilihan (untuk badge landing page & bilik). */
router.get('/status', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT status_pemilihan FROM settings WHERE id = 1');
    res.json({ status_pemilihan: rows[0]?.status_pemilihan || 'ditutup' });
  } catch (err) {
    next(err);
  }
});

/** Daftar kandidat untuk publik (tanpa data suara). */
router.get('/candidates', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, nomor_urut, nama, kelas, foto, visi, misi FROM candidates ORDER BY nomor_urut ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

/** Statistik partisipasi publik (hanya persentase, tanpa perolehan kandidat). */
router.get('/stats', async (req, res, next) => {
  try {
    const [[totalRow]] = await pool.execute('SELECT COUNT(*) AS total FROM voters');
    const [[votedRow]] = await pool.execute('SELECT COUNT(*) AS total FROM votes');
    const total = Number(totalRow.total);
    const voted = Number(votedRow.total);
    res.json({
      total_pemilih: total,
      sudah_memilih: voted,
      persentase: participation(total, voted),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
