import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { candidatePhotoUpload, csvUpload, removeUploadedFile } from '../middleware/upload.js';
import { rfidLookupLimiter } from '../middleware/rateLimit.js';
import { generateToken, normalize, participation } from '../utils/helpers.js';

const router = Router();
router.use(requireAdmin);

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function discardCandidateUpload(file) {
  if (!file) return;
  try {
    await removeUploadedFile(file);
  } catch (error) {
    console.error('Gagal menghapus foto kandidat sementara.', error);
  }
}

// ===================== DASHBOARD =====================
router.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const [[totalRow]] = await pool.execute('SELECT COUNT(*) AS total FROM voters');
    const [[votedRow]] = await pool.execute('SELECT COUNT(*) AS total FROM votes');
    const [[statusRow]] = await pool.execute('SELECT status_pemilihan FROM settings WHERE id = 1');
    const total = Number(totalRow.total);
    const voted = Number(votedRow.total);
    res.json({
      total_pemilih: total,
      sudah_memilih: voted,
      belum_memilih: Math.max(total - voted, 0),
      total_suara: voted,
      persentase: participation(total, voted),
      status_pemilihan: statusRow?.status_pemilihan || 'ditutup',
    });
  })
);

// ===================== KANDIDAT =====================
router.get(
  '/candidates',
  asyncRoute(async (req, res) => {
    const [rows] = await pool.execute(
      `SELECT c.id, c.nomor_urut, c.nama, c.kelas, c.foto, c.visi, c.misi, c.pemilih_id,
              (SELECT COUNT(*) FROM votes v WHERE v.candidate_id = c.id) AS jumlah_suara
       FROM candidates c ORDER BY c.nomor_urut ASC`
    );
    res.json(rows);
  })
);

const candidateSchema = z.object({
  nomor_urut: z.coerce.number().int().min(1, 'Nomor urut minimal 1'),
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100),
  kelas: z.string().trim().min(1, 'Kelas wajib diisi').max(50),
  visi: z.string().trim().min(1, 'Visi wajib diisi').max(2000),
  misi: z.string().trim().min(1, 'Misi wajib diisi').max(4000),
  pemilih_id: z.coerce.number().int().positive().optional(),
});

router.post(
  '/candidates',
  candidatePhotoUpload,
  asyncRoute(async (req, res) => {
    const parsed = candidateSchema.safeParse(req.body);
    if (!parsed.success) {
      await discardCandidateUpload(req.file);
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    try {
      if (d.pemilih_id) {
        const [voters] = await pool.execute('SELECT id, nama, kelas FROM voters WHERE id = ?', [d.pemilih_id]);
        if (!voters.length) {
          await discardCandidateUpload(req.file);
          return res.status(404).json({ message: 'Data pemilih untuk kandidat tidak ditemukan.' });
        }
        const [linkedCandidates] = await pool.execute(
          `SELECT id FROM candidates
           WHERE pemilih_id = ?
              OR (LOWER(TRIM(nama)) = LOWER(?) AND LOWER(TRIM(kelas)) = LOWER(?))
           LIMIT 1`,
          [d.pemilih_id, voters[0].nama, voters[0].kelas]
        );
        if (linkedCandidates.length) {
          await discardCandidateUpload(req.file);
          return res.status(409).json({ message: 'Siswa ini sudah terdaftar sebagai kandidat.' });
        }
      }
      const [duplicates] = await pool.execute(
        'SELECT id FROM candidates WHERE nomor_urut = ? LIMIT 1',
        [d.nomor_urut]
      );
      if (duplicates.length) {
        await discardCandidateUpload(req.file);
        return res.status(409).json({ message: `Nomor urut ${d.nomor_urut} sudah dipakai kandidat lain.` });
      }
      const [result] = await pool.execute(
        `INSERT INTO candidates (nomor_urut, nama, kelas, foto, visi, misi, pemilih_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          d.nomor_urut,
          d.nama,
          d.kelas,
          req.file ? `/uploads/${req.file.filename}` : null,
          d.visi,
          d.misi,
          d.pemilih_id ?? null,
        ]
      );
      res.status(201).json({
        id: result.insertId,
        ...d,
        foto: req.file ? `/uploads/${req.file.filename}` : null,
        jumlah_suara: 0,
        pemilih_id: d.pemilih_id ?? null,
      });
    } catch (err) {
      await discardCandidateUpload(req.file);
      if (err.code === 'ER_DUP_ENTRY') {
        if (d.pemilih_id) {
          const [voters] = await pool.execute('SELECT nama, kelas FROM voters WHERE id = ?', [d.pemilih_id]);
          if (voters.length) {
            const [linkedCandidates] = await pool.execute(
              `SELECT id FROM candidates
               WHERE pemilih_id = ?
                  OR (LOWER(TRIM(nama)) = LOWER(?) AND LOWER(TRIM(kelas)) = LOWER(?))
               LIMIT 1`,
              [d.pemilih_id, voters[0].nama, voters[0].kelas]
            );
            if (linkedCandidates.length) {
              return res.status(409).json({ message: 'Siswa ini sudah terdaftar sebagai kandidat.' });
            }
          }
        }
        return res.status(409).json({ message: `Nomor urut ${d.nomor_urut} sudah dipakai kandidat lain.` });
      }
      throw err;
    }
  })
);

router.put(
  '/candidates/:id',
  candidatePhotoUpload,
  asyncRoute(async (req, res) => {
    const parsed = candidateSchema.safeParse(req.body);
    if (!parsed.success) {
      await discardCandidateUpload(req.file);
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      await discardCandidateUpload(req.file);
      return res.status(400).json({ message: 'ID kandidat tidak valid.' });
    }

    let existing;
    try {
      const [existingRows] = await pool.execute('SELECT id, foto FROM candidates WHERE id = ?', [id]);
      existing = existingRows[0];
    } catch (error) {
      await discardCandidateUpload(req.file);
      throw error;
    }
    if (!existing) {
      await discardCandidateUpload(req.file);
      return res.status(404).json({ message: 'Kandidat tidak ditemukan.' });
    }

    const removePhoto = req.body.hapus_foto === 'true' && !req.file;
    const nextPhoto = req.file
      ? `/uploads/${req.file.filename}`
      : removePhoto
        ? null
        : existing.foto;
    let updateSucceeded = false;
    try {
      const [duplicates] = await pool.execute(
        'SELECT id FROM candidates WHERE nomor_urut = ? AND id <> ? LIMIT 1',
        [d.nomor_urut, id]
      );
      if (duplicates.length) {
        await discardCandidateUpload(req.file);
        return res.status(409).json({ message: `Nomor urut ${d.nomor_urut} sudah dipakai kandidat lain.` });
      }
      await pool.execute(
        'UPDATE candidates SET nomor_urut = ?, nama = ?, kelas = ?, foto = ?, visi = ?, misi = ? WHERE id = ?',
        [d.nomor_urut, d.nama, d.kelas, nextPhoto, d.visi, d.misi, id]
      );
      updateSucceeded = true;
      const [rows] = await pool.execute(
        `SELECT c.id, c.nomor_urut, c.nama, c.kelas, c.foto, c.visi, c.misi, c.pemilih_id,
                (SELECT COUNT(*) FROM votes v WHERE v.candidate_id = c.id) AS jumlah_suara
         FROM candidates c WHERE c.id = ?`,
        [id]
      );
      if (existing.foto && existing.foto !== nextPhoto) {
        try {
          await removeUploadedFile(existing.foto);
        } catch (cleanupError) {
          console.error('Gagal menghapus foto kandidat lama.', cleanupError);
        }
      }
      res.json(rows[0]);
    } catch (err) {
      if (!updateSucceeded) {
        await discardCandidateUpload(req.file);
      } else if (existing.foto && existing.foto !== nextPhoto) {
        try {
          await removeUploadedFile(existing.foto);
        } catch (cleanupError) {
          console.error('Gagal menghapus foto kandidat lama.', cleanupError);
        }
      }
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: `Nomor urut ${d.nomor_urut} sudah dipakai kandidat lain.` });
      }
      throw err;
    }
  })
);

router.delete(
  '/candidates/:id',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: 'ID kandidat tidak valid.' });
    }
    const [candidateRows] = await pool.execute('SELECT id, foto FROM candidates WHERE id = ?', [id]);
    if (!candidateRows.length) return res.status(404).json({ message: 'Kandidat tidak ditemukan.' });
    const [[countRow]] = await pool.execute('SELECT COUNT(*) AS total FROM votes WHERE candidate_id = ?', [id]);
    if (Number(countRow.total) > 0) {
      return res.status(409).json({
        message: 'Kandidat sudah memiliki suara dan tidak dapat dihapus.',
      });
    }
    const [result] = await pool.execute('DELETE FROM candidates WHERE id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Kandidat tidak ditemukan.' });
    if (candidateRows[0].foto) {
      try {
        await removeUploadedFile(candidateRows[0].foto);
      } catch (cleanupError) {
        console.error('Gagal menghapus foto kandidat yang sudah dihapus.', cleanupError);
      }
    }
    res.json({ message: 'Kandidat berhasil dihapus.' });
  })
);

// ===================== PEMILIH =====================
const voterSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100),
  kelas: z.string().trim().min(1, 'Kelas wajib diisi').max(50),
});
const createVoterSchema = voterSchema.extend({
  rfid_uid: z.string().max(64).optional(),
});

router.get(
  '/rfid/lookup',
  rfidLookupLimiter,
  asyncRoute(async (req, res) => {
    const uid = normalize(req.query.uid);
    if (!uid || uid.length > 64) {
      return res.status(400).json({ message: 'UID RFID wajib diisi (maks 64 karakter).' });
    }
    const [rows] = await pool.execute(
      'SELECT id, nama, kelas, status_memilih FROM voters WHERE rfid_uid = ? LIMIT 1',
      [uid]
    );
    if (!rows.length) return res.json({ found: false });
    const voter = rows[0];
    return res.json({
      found: true,
      voter: {
        id: voter.id,
        nama: voter.nama,
        kelas: voter.kelas,
        status_memilih: Number(voter.status_memilih),
      },
    });
  })
);

router.get(
  '/voters',
  asyncRoute(async (req, res) => {
    const q = `%${String(req.query.q || '').trim()}%`;
    const kelas = String(req.query.kelas || '').trim();
    const status = String(req.query.status || '').trim(); // '' | '0' | '1'
    const where = ['(nama LIKE ? OR kelas LIKE ? OR token LIKE ?)'];
    const args = [q, q, q];
    if (kelas) {
      where.push('kelas = ?');
      args.push(kelas);
    }
    if (status === '0' || status === '1') {
      where.push('status_memilih = ?');
      args.push(Number(status));
    }
    const [rows] = await pool.execute(
      `SELECT id, nama, kelas, token, rfid_uid, status_memilih FROM voters
       WHERE ${where.join(' AND ')} ORDER BY nama ASC`,
      args
    );
    res.json(rows);
  })
);

/** Daftar opsi kelas untuk filter. */
router.get(
  '/voters/kelas',
  asyncRoute(async (req, res) => {
    const [rows] = await pool.execute('SELECT DISTINCT kelas FROM voters ORDER BY kelas ASC');
    res.json(rows.map((r) => r.kelas));
  })
);

router.post(
  '/voters',
  asyncRoute(async (req, res) => {
    const parsed = createVoterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    const { nama, kelas } = parsed.data;
    const uid = normalize(parsed.data.rfid_uid) || null;
    if (uid && uid.length > 64) {
      return res.status(400).json({ message: 'UID RFID maksimal 64 karakter.' });
    }
    if (uid) {
      const [duplicateUid] = await pool.execute('SELECT id FROM voters WHERE rfid_uid = ? LIMIT 1', [uid]);
      if (duplicateUid.length) return res.status(409).json({ message: 'UID sudah terdaftar.' });
    }
    // Token unik otomatis (6 karakter, tanpa karakter ambigu)
    let token = '';
    for (let i = 0; i < 10; i++) {
      token = generateToken(6);
      const [dup] = await pool.execute('SELECT id FROM voters WHERE token = ?', [token]);
      if (!dup.length) break;
    }
    try {
      const [result] = await pool.execute(
        'INSERT INTO voters (nama, kelas, token, rfid_uid, status_memilih) VALUES (?, ?, ?, ?, 0)',
        [nama, kelas, token, uid]
      );
      res.status(201).json({ id: result.insertId, nama, kelas, token, rfid_uid: uid, status_memilih: 0 });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        if (uid) {
          const [duplicateUid] = await pool.execute('SELECT id FROM voters WHERE rfid_uid = ? LIMIT 1', [uid]);
          if (duplicateUid.length) return res.status(409).json({ message: 'UID sudah terdaftar.' });
        }
        return res.status(409).json({ message: 'Data duplikat terdeteksi (token/UID).' });
      }
      throw err;
    }
  })
);

router.put(
  '/voters/:id',
  asyncRoute(async (req, res) => {
    const parsed = voterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }
    const id = Number(req.params.id);
    const [result] = await pool.execute('UPDATE voters SET nama = ?, kelas = ? WHERE id = ?', [
      parsed.data.nama,
      parsed.data.kelas,
      id,
    ]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Pemilih tidak ditemukan.' });
    const [rows] = await pool.execute(
      'SELECT id, nama, kelas, token, rfid_uid, status_memilih FROM voters WHERE id = ?',
      [id]
    );
    res.json(rows[0]);
  })
);

router.delete(
  '/voters/:id',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const [result] = await pool.execute('DELETE FROM voters WHERE id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Pemilih tidak ditemukan.' });
    res.json({ message: 'Pemilih berhasil dihapus.' });
  })
);

/** Buat ulang token pemilih. */
router.post(
  '/voters/:id/token',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    let token = '';
    for (let i = 0; i < 10; i++) {
      token = generateToken(6);
      const [dup] = await pool.execute('SELECT id FROM voters WHERE token = ? AND id <> ?', [token, id]);
      if (!dup.length) break;
    }
    const [result] = await pool.execute('UPDATE voters SET token = ? WHERE id = ?', [token, id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Pemilih tidak ditemukan.' });
    res.json({ id, token });
  })
);

/** Pendaftaran RFID per pemilih — menerima scan langsung (keyboard-wedge). */
router.post(
  '/voters/:id/rfid',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const uid = normalize(req.body?.uid);
    if (!uid || uid.length > 64) {
      return res.status(400).json({ message: 'UID RFID wajib diisi (maks 64 karakter).' });
    }
    const [dup] = await pool.execute('SELECT id, nama FROM voters WHERE rfid_uid = ? AND id <> ?', [uid, id]);
    if (dup.length) {
      return res.status(409).json({ message: `UID ini sudah dipakai oleh ${dup[0].nama}.` });
    }
    try {
      const [result] = await pool.execute('UPDATE voters SET rfid_uid = ? WHERE id = ?', [uid, id]);
      if (!result.affectedRows) return res.status(404).json({ message: 'Pemilih tidak ditemukan.' });
      res.json({ id, rfid_uid: uid });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        const [duplicates] = await pool.execute(
          'SELECT nama FROM voters WHERE rfid_uid = ? AND id <> ? LIMIT 1',
          [uid, id]
        );
        if (duplicates.length) {
          return res.status(409).json({ message: `UID ini sudah dipakai oleh ${duplicates[0].nama}.` });
        }
        return res.status(409).json({ message: 'UID RFID sudah terdaftar pada pemilih lain.' });
      }
      throw err;
    }
  })
);

/** Hapus RFID pemilih. */
router.delete(
  '/voters/:id/rfid',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await pool.execute('UPDATE voters SET rfid_uid = NULL WHERE id = ?', [id]);
    res.json({ message: 'UID RFID dihapus.' });
  })
);

/** Import CSV (opsional): kolom nama,kelas[,token][,rfid_uid] — baris pertama header. */
router.post(
  '/voters/import',
  (req, res, next) => {
    csvUpload.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ukuran file maksimal 2 MB.' });
        if (err.message === 'FORMAT_CSV') return res.status(400).json({ message: 'File harus berupa CSV.' });
        return next(err);
      }
      next();
    });
  },
  asyncRoute(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'File CSV wajib diunggah.' });
    const text = req.file.buffer.toString('utf8');
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return res.status(400).json({ message: 'CSV tidak berisi data.' });
    let inserted = 0;
    let skipped = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const [nama, kelas, tokenRaw, uidRaw] = cols;
      if (!nama || !kelas) {
        skipped++;
        continue;
      }
      let token = tokenRaw ? normalize(tokenRaw) : '';
      if (!token) {
        token = generateToken(6);
        const [dup] = await pool.execute('SELECT id FROM voters WHERE token = ?', [token]);
        if (dup.length) {
          skipped++;
          continue;
        }
      }
      try {
        await pool.execute(
          'INSERT INTO voters (nama, kelas, token, rfid_uid, status_memilih) VALUES (?, ?, ?, ?, 0)',
          [nama, kelas, token, uidRaw ? normalize(uidRaw) : null]
        );
        inserted++;
      } catch {
        skipped++;
      }
    }
    res.json({ message: `Import selesai: ${inserted} data ditambahkan, ${skipped} dilewati.`, inserted, skipped });
  })
);

// ===================== PENGATURAN =====================
router.get(
  '/settings',
  asyncRoute(async (req, res) => {
    const [rows] = await pool.execute('SELECT status_pemilihan FROM settings WHERE id = 1');
    res.json({ status_pemilihan: rows[0]?.status_pemilihan || 'ditutup' });
  })
);

router.post(
  '/settings/toggle',
  asyncRoute(async (req, res) => {
    const action = String(req.body?.action || '');
    if (action !== 'buka' && action !== 'tutup') {
      return res.status(400).json({ message: 'Aksi tidak dikenal.' });
    }
    if (action === 'buka') {
      const [[row]] = await pool.execute('SELECT COUNT(*) AS total FROM candidates');
      if (Number(row.total) < 3) {
        return res.status(400).json({
          message: 'Pemilihan hanya bisa dibuka jika kandidat minimal 3.',
        });
      }
    }
    await pool.execute('UPDATE settings SET status_pemilihan = ? WHERE id = 1', [
      action === 'buka' ? 'dibuka' : 'ditutup',
    ]);
    res.json({
      status_pemilihan: action === 'buka' ? 'dibuka' : 'ditutup',
      message: action === 'buka' ? 'Pemilihan berhasil dibuka.' : 'Pemilihan berhasil ditutup.',
    });
  })
);

// ===================== QUICK COUNT (terkunci saat pemilihan dibuka) =====================
router.get(
  '/quickcount',
  asyncRoute(async (req, res) => {
    const [[statusRow]] = await pool.execute('SELECT status_pemilihan FROM settings WHERE id = 1');
    if (statusRow?.status_pemilihan !== 'ditutup') {
      return res.status(403).json({
        message: 'Quick count hanya dapat diakses setelah pemilihan ditutup.',
      });
    }
    const [rows] = await pool.execute(
      `SELECT c.id, c.nomor_urut, c.nama, c.kelas, c.foto, COUNT(v.id) AS jumlah_suara
       FROM candidates c
       LEFT JOIN votes v ON v.candidate_id = c.id
       GROUP BY c.id, c.nomor_urut, c.nama, c.kelas, c.foto
       ORDER BY c.nomor_urut ASC`
    );
    const [[totalRow]] = await pool.execute('SELECT COUNT(*) AS total FROM votes');
    const total = Number(totalRow.total);
    const result = rows.map((r) => ({
      ...r,
      jumlah_suara: Number(r.jumlah_suara),
      persentase: total ? Math.round((Number(r.jumlah_suara) / total) * 1000) / 10 : 0,
    }));

    // Pemenang — tangani kasus seri dan 0 suara
    const max = Math.max(...result.map((r) => r.jumlah_suara), 0);
    let pemenang = null;
    let seri = false;
    if (max > 0) {
      const leaders = result.filter((r) => r.jumlah_suara === max);
      seri = leaders.length > 1;
      pemenang = leaders.map((l) => ({ id: l.id, nama: l.nama, nomor_urut: l.nomor_urut }));
    }

    res.json({ total_suara: total, kandidat: result, pemenang, seri });
  })
);

export default router;
