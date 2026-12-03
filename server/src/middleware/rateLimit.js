import rateLimit from 'express-rate-limit';

/** Rate limit khusus endpoint login (token, RFID, admin). */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.' },
});

/** Rate limit umum untuk API. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
});

/** Rate limit lookup UID admin untuk mencegah penyalahgunaan pembacaan kartu. */
export const rfidLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak pencarian RFID. Coba lagi sebentar.' },
});
