import { Router } from 'express';
import { z } from 'zod';
import { pool, getConnection } from '../db.js';
import { requireVoter } from '../middleware/auth.js';

const router = Router();

const voteSchema = z.object({
  candidate_id: z.coerce.number().int().positive('Kandidat tidak valid'),
});

/** Info sesi pemilih (tidak membocorkan token/uid). */
router.get('/me', requireVoter, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id, nama, kelas FROM voters WHERE id = ?', [
      req.voter.id,
    ]);
    if (!rows.length) return res.status(401).json({ message: 'Pemilih tidak ditemukan.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

/** Daftar kandidat lengkap untuk bilik suara (dilindungi sesi pemilih). */
router.get('/candidates', requireVoter, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, nomor_urut, nama, kelas, foto, visi, misi FROM candidates ORDER BY nomor_urut ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

/**
 * Simpan suara — SATU PEMILIH = SATU SUARA.
 * Transaksi: SELECT ... FOR UPDATE baris pemilih, cek status_memilih,
 * cek pemilihan dibuka, cek kandidat valid, INSERT vote, UPDATE status, COMMIT.
 * Identitas pemilih dari sesi server (req.voter), bukan dari body request.
 */
router.post('/vote', requireVoter, async (req, res, next) => {
  const parsed = voteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  const candidateId = parsed.data.candidate_id;
  const voterId = req.voter.id;

  const conn = await getConnection();
  try {
    await conn.beginTransaction();

    // 1. Kunci baris pemilih
    const [voters] = await conn.execute(
      'SELECT id, status_memilih FROM voters WHERE id = ? FOR UPDATE',
      [voterId]
    );
    if (!voters.length) {
      await conn.rollback();
      return res.status(401).json({ message: 'Pemilih tidak ditemukan.' });
    }
    if (Number(voters[0].status_memilih) === 1) {
      await conn.rollback();
      return res.status(409).json({ message: 'Anda sudah menggunakan hak pilih.' });
    }

    // 2. Pemilihan harus dibuka
    const [settings] = await conn.execute(
      "SELECT status_pemilihan FROM settings WHERE id = 1 FOR UPDATE"
    );
    if (!settings.length || settings[0].status_pemilihan !== 'dibuka') {
      await conn.rollback();
      return res.status(403).json({
        message: 'Pemilihan sedang ditutup. Anda tidak dapat memberikan suara.',
      });
    }

    // 3. Kandidat harus valid
    const [cands] = await conn.execute('SELECT id FROM candidates WHERE id = ?', [candidateId]);
    if (!cands.length) {
      await conn.rollback();
      return res.status(400).json({ message: 'Kandidat tidak valid.' });
    }

    // 4. Insert suara (UNIQUE voter_id menjamin 1 suara per pemilih)
    await conn.execute('INSERT INTO votes (voter_id, candidate_id) VALUES (?, ?)', [
      voterId,
      candidateId,
    ]);

    // 5. Tandai pemilih sudah memilih
    await conn.execute('UPDATE voters SET status_memilih = 1 WHERE id = ?', [voterId]);

    await conn.commit();
    return res.json({ message: 'Suara berhasil disimpan. Terima kasih atas partisipasi Anda.' });
  } catch (err) {
    await conn.rollback().catch(() => {});
    // Duplikat: pemilih sudah pernah menyimpan suara
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      return res.status(409).json({ message: 'Anda sudah menggunakan hak pilih.' });
    }
    next(err);
  } finally {
    conn.release();
  }
});

export default router;
