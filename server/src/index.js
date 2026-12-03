import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import votingRoutes from './routes/voting.js';
import adminRoutes from './routes/admin.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { ensureCandidateVoterLink } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);

// Keamanan header
app.use(
  helmet({
    contentSecurityPolicy: false, // API saja; frontend dijalankan Vite
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS terbatas
app.use(
  cors({
    origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

// Folder upload: hanya melayani gambar (tidak bisa mengeksekusi script)
const uploadsDir = path.resolve(__dirname, '..', 'uploads');
app.use(
  '/uploads',
  express.static(uploadsDir, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
      if (!/\.(jpg|jpeg|png|webp)$/i.test(filePath)) {
        res.status(403).end();
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);
app.use('/uploads', (req, res) => res.sendStatus(404));

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/voting', votingRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// 404 API
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));

// Produksi: sajikan build client (client/dist) bila tersedia
const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api\/).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Error handler global
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') {
    return res.status(400).json({ message: 'Ukuran file maksimal 2 MB.' });
  }
  console.error('[ERROR]', err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});

ensureCandidateVoterLink()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`SuaraKita API berjalan di http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Gagal menyiapkan relasi kandidat-pemilih.', error);
    process.exitCode = 1;
  });
