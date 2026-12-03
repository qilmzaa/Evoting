import crypto from 'node:crypto';

/** Karakter token tanpa ambigu (tanpa 0, O, 1, I, L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Buat token unik 6 karakter (tanpa karakter ambigu). */
export function generateToken(len = 6) {
  let out = '';
  const bytes = crypto.randomBytes(len);
  for (let i = 0; i < len; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

/** Normalisasi input pemilih: trim + huruf besar. */
export function normalize(str) {
  return String(str ?? '').trim().toUpperCase();
}

/** Nomor acak untuk nama file upload (tidak bisa ditebak). */
export function randomFilename(ext) {
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
}

/** Hitung partisipasi. */
export function participation(total, voted) {
  if (!total) return 0;
  return Math.round((voted / total) * 1000) / 10;
}
