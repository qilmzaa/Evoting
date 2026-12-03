import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, unlink } from 'node:fs/promises';
import { randomFilename } from '../utils/helpers.js';

const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    mkdir(uploadsDir, { recursive: true }).then(() => cb(null, uploadsDir), cb);
  },
  filename: (_req, file, cb) => cb(null, randomFilename(ALLOWED[file.mimetype] || '.jpg')),
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED[file.mimetype]) return cb(null, true);
    cb(new Error('FORMAT_FILE'));
  },
});

export async function removeUploadedFile(fileOrPath) {
  if (!fileOrPath) return;
  const filename = path.basename(typeof fileOrPath === 'string' ? fileOrPath : fileOrPath.filename);
  if (filename === '.' || filename === '..') throw new Error('Nama file upload tidak valid.');
  try {
    await unlink(path.join(uploadsDir, filename));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function hasValidImageSignature(file) {
  const buffer = await readFile(file.path);
  if (file.mimetype === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (file.mimetype === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    );
  }
  return (
    file.mimetype === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  );
}

export function candidatePhotoUpload(req, res, next) {
  upload.single('foto')(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Ukuran foto maksimal 2 MB.' });
      }
      if (error.message === 'FORMAT_FILE') {
        return res.status(400).json({ message: 'Format foto harus JPG, PNG, atau WEBP.' });
      }
      return next(error);
    }

    if (!req.file) return next();
    hasValidImageSignature(req.file)
      .then(async (valid) => {
        if (valid) return next();
        await removeUploadedFile(req.file);
        return res.status(400).json({ message: 'File bukan gambar JPG, PNG, atau WEBP yang valid.' });
      })
      .catch(async (validationError) => {
        try {
          await removeUploadedFile(req.file);
        } catch (cleanupError) {
          console.error('Gagal membersihkan foto upload yang tidak valid.', cleanupError);
        }
        next(validationError);
      });
  });
}

/** Upload CSV (import pemilih) — maks 2 MB, hanya .csv. */
export const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      /\.csv$/i.test(file.originalname || '');
    if (ok) return cb(null, true);
    cb(new Error('FORMAT_CSV'));
  },
});

export default upload;
