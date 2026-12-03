/**
 * Uji 10 request voting SERENTAK untuk satu pemilih.
 * Hasil yang benar: hanya 1 suara tersimpan.
 * Jalankan: npm run test:concurrent (di folder server)
 */
const BASE = process.env.BASE_URL || 'http://localhost:3001';
import { pool } from '../src/db.js';

function cookiesFrom(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}

async function api(path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  return { status: res.status, data, cookie: cookiesFrom(res) };
}

async function main() {
  console.log('\n=== UJI 10 VOTE SERENTAK (SATU PEMILIH) ===\n');

  // 1. Login admin, pastikan pemilihan dibuka
  const admin = await api('/api/auth/admin', {
    method: 'POST',
    body: { username: 'admin', password: 'admin123' },
  });
  if (admin.status !== 200) {
    console.error('Gagal login admin:', admin.status, admin.data);
    process.exit(1);
  }
  await api('/api/admin/settings/toggle', {
    method: 'POST',
    cookie: admin.cookie,
    body: { action: 'buka' },
  });

  // 2. Buat pemilih uji khusus
  const voterRes = await api('/api/admin/voters', {
    method: 'POST',
    cookie: admin.cookie,
    body: { nama: 'Uji Serentak', kelas: 'XI UJI' },
  });
  if (voterRes.status !== 201) {
    console.error('Gagal membuat pemilih:', voterRes.status, voterRes.data);
    process.exit(1);
  }
  const voter = voterRes.data;

  // 3. Login pemilih
  const login = await api('/api/auth/voter/token', {
    method: 'POST',
    body: { token: voter.token },
  });
  if (login.status !== 200) {
    console.error('Gagal login pemilih:', login.status, login.data);
    process.exit(1);
  }

  // 4. Kirim 10 request voting serentak
  const requests = Array.from({ length: 10 }, (_, i) =>
    api('/api/voting/vote', {
      method: 'POST',
      cookie: login.cookie,
      body: { candidate_id: (i % 3) + 1 }, // sengaja beda-beda kandidat
    })
  );
  const responses = await Promise.all(requests);
  const okCount = responses.filter((r) => r.status === 200).length;
  const rejected = responses.filter((r) => r.status === 409);

  console.log(`Respons 200 (suara masuk): ${okCount}`);
  console.log(`Respons 409 (ditolak)    : ${rejected.length}`);
  responses.forEach((r, i) => console.log(`  req#${i + 1}: ${r.status} ${r.data?.message || ''}`));

  // 5. Verifikasi langsung di database via endpoint admin
  const dashboard = await api('/api/admin/dashboard', { cookie: admin.cookie });
  const voters = await api('/api/admin/voters?q=Uji Serentak', { cookie: admin.cookie });
  const me = voters.data?.find((v) => v.nama === 'Uji Serentak');
  const statusMemilih = me?.status_memilih;

  console.log(`\nStatus pemilih: status_memilih=${statusMemilih}`);
  console.log(`Total suara di sistem: ${dashboard.data?.total_suara}`);

  const pass = okCount === 1 && rejected.length === 9 && Number(statusMemilih) === 1;
  console.log(`\nHASIL: ${pass ? 'LULUS — hanya 1 suara tersimpan' : 'GAGAL'}`);

  // 6. Bersihkan (vote ikut ter-cascade saat pemilih dihapus)
  await api(`/api/admin/voters/${me.id}`, { method: 'DELETE', cookie: admin.cookie });
  await api('/api/admin/settings/toggle', {
    method: 'POST',
    cookie: admin.cookie,
    body: { action: 'tutup' },
  });
  await api('/api/auth/logout', { method: 'POST', cookie: admin.cookie });

  await pool.end();
  process.exitCode = pass ? 0 : 1;
}

main().catch((err) => {
  console.error('ERROR:', err);
  process.exit(1);
});
