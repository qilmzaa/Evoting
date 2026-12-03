import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'suarakita-dev-secret';

const cookieBase = {
  httpOnly: true,
  sameSite: 'strict',
  // Set COOKIE_SECURE=true bila sudah di belakang HTTPS
  secure: process.env.COOKIE_SECURE === 'true',
};

export function setAdminCookie(res, payload) {
  res.cookie('sk_admin', jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' }), {
    ...cookieBase,
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  });
}

export function setVoterCookie(res, payload) {
  res.cookie('sk_voter', jwt.sign(payload, JWT_SECRET, { expiresIn: '30m' }), {
    ...cookieBase,
    maxAge: 30 * 60 * 1000,
    path: '/',
  });
}

export function clearCookies(res) {
  res.clearCookie('sk_admin', { ...cookieBase, path: '/' });
  res.clearCookie('sk_voter', { ...cookieBase, path: '/' });
}

function verify(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

/** Proteksi endpoint admin. */
export function requireAdmin(req, res, next) {
  const data = verify(req.cookies?.sk_admin);
  if (!data || data.role !== 'admin') {
    return res.status(401).json({ message: 'Sesi admin tidak valid. Silakan login ulang.' });
  }
  req.admin = data;
  next();
}

/** Proteksi endpoint pemilih. */
export function requireVoter(req, res, next) {
  const data = verify(req.cookies?.sk_voter);
  if (!data || data.role !== 'voter') {
    return res.status(401).json({ message: 'Sesi pemilih tidak valid. Silakan login ulang.' });
  }
  req.voter = data; // hanya { id, role } — token/uid tidak pernah disimpan di sesi
  next();
}

/** Baca sesi admin & pemilih dari cookie (tanpa menolak request). */
export function getSessions(req) {
  const admin = verify(req.cookies?.sk_admin);
  const voter = verify(req.cookies?.sk_voter);
  return {
    admin:
      admin && admin.role === 'admin'
        ? { id: admin.id, username: admin.username }
        : null,
    voter: voter && voter.role === 'voter' ? { id: voter.id } : null,
  };
}
