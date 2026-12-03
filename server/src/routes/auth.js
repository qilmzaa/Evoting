import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../db.js';
import { setAdminCookie, setVoterCookie, clearCookies, getSessions } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { normalize } from '../utils/helpers.js';

const router = Router();

const tokenSchema = z.object({
  token: z.string().trim().min(1, 'Token wajib diisi').max(32),
});
const rfidSchema = z.object({
  uid: z.string().trim().min(1, 'UID wajib diisi').max(64),
});
const adminSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi').max(50),
  password: z.string().min(1, 'Password wajib diisi').max(200),
});

/** Cari pemilih berdasarkan kolom (token / rfid) lalu validasi status. */
async function loginVoterBy(column, value, res) {
  const [rows] = await pool.execute(
    `SELECT id, nama, kelas, status_memilih FROM voters WHERE ${column} = ?`,
    [value]
  );
  const voter = rows[0];
  if (!voter) {
    return res.status(401).json({
      message: column === 'token'
        ? 'Token tidak terdaftar. Periksa kembali kode token Anda.'
        : 'Kartu RFID tidak terdaftar. Hubungi panitia.',
    });
  }
  if (Number(voter.status_memilih) === 1) {
    return res.status(403).json({ message: 'Anda sudah menggunakan hak pilih.' });
  }
  setVoterCookie(res, { id: voter.id, role: 'voter' });
  // Jangan kirim token/uid ke client
  return res.json({ id: voter.id, nama: voter.nama, kelas: voter.kelas });
}

/** Login pemilih dengan token. */
router.post('/voter/token', loginLimiter, async (req, res, next) => {
  try {
    const parsed = tokenSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    await loginVoterBy('token', normalize(parsed.data.token), res);
  } catch (err) {
    next(err);
  }
});

/** Login pemilih dengan RFID (reader keyboard-wedge: ketik UID + Enter). */
router.post('/voter/rfid', loginLimiter, async (req, res, next) => {
  try {
    const parsed = rfidSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    await loginVoterBy('rfid_uid', normalize(parsed.data.uid), res);
  } catch (err) {
    next(err);
  }
});

/** Login admin. */
router.post('/admin', loginLimiter, async (req, res, next) => {
  try {
    const parsed = adminSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    const { username, password } = parsed.data;
    const [rows] = await pool.execute('SELECT id, username, password FROM admins WHERE username = ?', [
      username,
    ]);
    const admin = rows[0];
    const ok = admin && (await bcrypt.compare(password, admin.password));
    if (!ok) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }
    setAdminCookie(res, { id: admin.id, username: admin.username, role: 'admin' });
    return res.json({ id: admin.id, username: admin.username });
  } catch (err) {
    next(err);
  }
});

/** Status sesi saat ini (admin &/atau pemilih). */
router.get('/session', (req, res) => {
  res.json(getSessions(req));
});

/** Logout (membersihkan kedua cookie). */
router.post('/logout', (req, res) => {
  clearCookies(res);
  res.json({ message: 'Berhasil keluar.' });
});

export default router;
