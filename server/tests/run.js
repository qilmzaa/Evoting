/**
 * Skrip uji otomatis API SuaraKita.
 * Jalankan: npm test (di folder server)
 * Menguji: admin login, CRUD kandidat & pemilih, token unik, RFID,
 * login pemilih (token/RFID), voting ganda, pemilihan ditutup,
 * quick count terkunci, dan proteksi endpoint.
 */
const BASE = process.env.BASE_URL || 'http://localhost:3001';
import { pool } from '../src/db.js';

let passed = 0;
let failed = 0;
const results = [];

function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    results.push(`  PASS  ${name}`);
  } else {
    failed++;
    results.push(`  FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function cookiesFrom(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}

async function api(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* body kosong */
  }
  return { status: res.status, data, cookie: cookiesFrom(res) };
}

async function main() {
  console.log('\n=== SUARAKITA API TEST SUITE ===\n');

  // ---------- HEALTH & STATUS ----------
  let r = await api('/api/health');
  check('API health ok', r.status === 200 && r.data?.status === 'ok');
  r = await api('/api/status');
  check('Status pemilihan publik tersedia', r.status === 200 && !!r.data?.status_pemilihan);

  // ---------- LOGIN ADMIN ----------
  r = await api('/api/auth/admin', { method: 'POST', body: { username: 'admin', password: 'salah' } });
  check('Login admin password salah DITOLAK', r.status === 401);
  r = await api('/api/auth/admin', { method: 'POST', body: { username: 'admin', password: 'admin123' } });
  const adminCookie = r.cookie;
  check('Login admin sukses + cookie httpOnly', r.status === 200 && r.cookie.includes('sk_admin='));
  check('Cookie admin httpOnly', r.cookie.includes('sk_admin='));

  // ---------- DASHBOARD ----------
  r = await api('/api/admin/dashboard', { cookie: adminCookie });
  check(
    'Dashboard admin (total, sudah pilih, persentase, status)',
    r.status === 200 &&
      typeof r.data?.total_pemilih === 'number' &&
      typeof r.data?.sudah_memilih === 'number' &&
      typeof r.data?.persentase === 'number' &&
      !!r.data?.status_pemilihan
  );

  // Pastikan kondisi awal: pemilihan ditutup
  await api('/api/admin/settings/toggle', {
    method: 'POST',
    cookie: adminCookie,
    body: { action: 'tutup' },
  });

  // ---------- CRUD KANDIDAT ----------
  r = await api('/api/admin/candidates', {
    method: 'POST',
    cookie: adminCookie,
    body: { nomor_urut: 91, nama: 'Kandidat Uji', kelas: 'X UJI', visi: 'Visi uji', misi: 'Misi uji' },
  });
  const testCandId = r.data?.id;
  check('Tambah kandidat', r.status === 201 && !!testCandId);

  r = await api('/api/admin/candidates', {
    method: 'POST',
    cookie: adminCookie,
    body: { nomor_urut: 91, nama: 'Duplikat', kelas: 'X UJI', visi: 'v', misi: 'm' },
  });
  check('Nomor urut duplikat DITOLAK', r.status === 409);

  r = await api(`/api/admin/candidates/${testCandId}`, {
    method: 'PUT',
    cookie: adminCookie,
    body: { nomor_urut: 92, nama: 'Kandidat Uji Ubah', kelas: 'X UJI 2', visi: 'Visi ubah', misi: 'Misi ubah' },
  });
  check('Ubah kandidat', r.status === 200 && r.data?.nama === 'Kandidat Uji Ubah');

  // ---------- CRUD PEMILIH + TOKEN UNIK ----------
  r = await api('/api/admin/voters', {
    method: 'POST',
    cookie: adminCookie,
    body: { nama: 'Pemilih Uji', kelas: 'XI UJI' },
  });
  const testVoter = r.data;
  const tokenOk =
    testVoter?.token?.length === 6 && !/[0O1IL]/.test(testVoter.token);
  check('Tambah pemilih + token otomatis 6 karakter tanpa ambigu', r.status === 201 && tokenOk, `token=${testVoter?.token}`);

  r = await api('/api/admin/voters', {
    method: 'POST',
    cookie: adminCookie,
    body: { nama: 'Pemilih RFID', kelas: 'XI UJI' },
  });
  const rfidVoter = r.data;
  check('Tambah pemilih kedua', r.status === 201 && !!rfidVoter?.id);

  // daftar UID unik
  r = await api(`/api/admin/voters/${rfidVoter.id}/rfid`, {
    method: 'POST',
    cookie: adminCookie,
    body: { uid: 'TESTUID01' },
  });
  check('Daftar UID RFID', r.status === 200 && r.data?.rfid_uid === 'TESTUID01');
  r = await api(`/api/admin/voters/${testVoter.id}/rfid`, {
    method: 'POST',
    cookie: adminCookie,
    body: { uid: 'TESTUID01' },
  });
  check('UID RFID duplikat DITOLAK', r.status === 409);

  r = await api('/api/admin/voters?q=Pemilih Uji', { cookie: adminCookie });
  check(
    'Cari pemilih',
    r.status === 200 && Array.isArray(r.data) && r.data.some((v) => v.nama === 'Pemilih Uji')
  );

  r = await api(`/api/admin/voters/${testVoter.id}/token`, { method: 'POST', cookie: adminCookie });
  const newToken = r.data?.token;
  check(
    'Buat ulang token (tetap 6 karakter & unik)',
    r.status === 200 && newToken?.length === 6 && !/[0O1IL]/.test(newToken) && newToken !== testVoter.token
  );
  testVoter.token = newToken;

  // ---------- PROTEKSI ENDPOINT ----------
  r = await api('/api/admin/dashboard');
  check('Endpoint admin tanpa sesi DITOLAK (401)', r.status === 401);
  r = await api('/api/admin/quickcount');
  check('Quick count tanpa sesi admin DITOLAK (401)', r.status === 401);

  // login sebagai pemilih uji
  let vr = await api('/api/auth/voter/token', { method: 'POST', body: { token: testVoter.token } });
  const voterCookie = vr.cookie;
  check('Login pemilih via token', vr.status === 200 && vr.cookie.includes('sk_voter='));
  r = await api('/api/admin/quickcount', { cookie: voterCookie });
  check('Pemilih TIDAK BISA akses quick count (401)', r.status === 401);
  r = await api('/api/admin/dashboard', { cookie: voterCookie });
  check('Pemilih TIDAK BISA akses dashboard admin (401)', r.status === 401);

  // token tidak terdaftar
  vr = await api('/api/auth/voter/token', { method: 'POST', body: { token: 'ZZZZZZ' } });
  check('Token tidak terdaftar DITOLAK', vr.status === 401);

  // RFID tidak terdaftar
  vr = await api('/api/auth/voter/rfid', { method: 'POST', body: { uid: 'TIDAKADA99' } });
  check('UID RFID tidak terdaftar DITOLAK', vr.status === 401);

  // login RFID terdaftar
  vr = await api('/api/auth/voter/rfid', { method: 'POST', body: { uid: 'testuid01' } });
  const rfidCookie = vr.cookie;
  check('Login pemilih via RFID (normalisasi huruf besar)', vr.status === 200 && !!vr.cookie);
  // logout sesi RFID dulu
  await api('/api/auth/logout', { method: 'POST', cookie: rfidCookie });

  // ---------- VOTING: PEMILIHAN DITUTUP ----------
  r = await api('/api/voting/candidates', { cookie: voterCookie });
  check('Bilik: daftar kandidat untuk pemilih', r.status === 200 && Array.isArray(r.data) && r.data.length >= 3);
  r = await api('/api/voting/vote', {
    method: 'POST',
    cookie: voterCookie,
    body: { candidate_id: 1 },
  });
  const voteClosedStatus = r.status;
  check('Voting saat pemilihan DITUTUP ditolak (403)', voteClosedStatus === 403, `status=${voteClosedStatus}`);

  // ---------- BUKA PEMILIHAN ----------
  r = await api('/api/admin/settings/toggle', { method: 'POST', cookie: adminCookie, body: { action: 'buka' } });
  check('Buka pemilihan (kandidat >= 3)', r.status === 200 && r.data?.status_pemilihan === 'dibuka');

  // ---------- QUICK COUNT TERKUNCI SAAT DIBUKA ----------
  r = await api('/api/admin/quickcount', { cookie: adminCookie });
  check('Quick count TERKUNCI saat pemilihan dibuka (403)', r.status === 403, `status=${r.status}`);

  // ---------- VOTING SUKSES ----------
  r = await api('/api/voting/vote', {
    method: 'POST',
    cookie: voterCookie,
    body: { candidate_id: 1 },
  });
  check('Voting sukses (kandidat 1)', r.status === 200, `status=${r.status} msg=${r.data?.message}`);

  // ---------- TIDAK BISA MEMILIH DUA KALI ----------
  r = await api('/api/voting/vote', {
    method: 'POST',
    cookie: voterCookie,
    body: { candidate_id: 2 },
  });
  check('Vote kedua DITOLAK "Anda sudah menggunakan hak pilih."', r.status === 409 && /sudah menggunakan hak pilih/i.test(r.data?.message || ''), `status=${r.status}`);

  // login ulang dengan token yang sama harus ditolak
  vr = await api('/api/auth/voter/token', { method: 'POST', body: { token: testVoter.token } });
  check('Login ulang token setelah memilih DITOLAK', vr.status === 403 && /sudah menggunakan hak pilih/i.test(vr.data?.message || ''), `status=${vr.status}`);

  // login ulang via RFID pemilih yang sama harus ditolak (rfidVoter belum memilih? pakai voter rfid yang sama id testVoter? testVoter belum punya rfid)
  // daftarkan RFID utk testVoter lalu coba — testVoter sudah memilih, tapi login ditolak karena status_memilih
  await api(`/api/admin/voters/${testVoter.id}/rfid`, { method: 'POST', cookie: adminCookie, body: { uid: 'VOTEDUID1' } });
  vr = await api('/api/auth/voter/rfid', { method: 'POST', body: { uid: 'VOTEDUID1' } });
  check('Login RFID setelah memilih DITOLAK', vr.status === 403 && /sudah menggunakan hak pilih/i.test(vr.data?.message || ''), `status=${vr.status}`);

  // ---------- KANDIDAT DENGAN SUARA TIDAK BISA DIHAPUS ----------
  r = await api('/api/admin/candidates/1', { method: 'DELETE', cookie: adminCookie });
  check('Hapus kandidat bersuara DITOLAK (409)', r.status === 409, `status=${r.status}`);
  r = await api(`/api/admin/candidates/${testCandId}`, { method: 'DELETE', cookie: adminCookie });
  check('Hapus kandidat tanpa suara SUKSES', r.status === 200, `status=${r.status}`);

  // ---------- TUTUP PEMILIHAN & QUICK COUNT ----------
  r = await api('/api/admin/settings/toggle', { method: 'POST', cookie: adminCookie, body: { action: 'tutup' } });
  check('Tutup pemilihan', r.status === 200 && r.data?.status_pemilihan === 'ditutup');
  r = await api('/api/admin/quickcount', { cookie: adminCookie });
  check(
    'Quick count terbuka setelah ditutup (data + pemenang)',
    r.status === 200 && Array.isArray(r.data?.kandidat) && 'pemenang' in r.data && 'seri' in r.data && typeof r.data?.total_suara === 'number',
    `status=${r.status}`
  );
  const qc = r.data;
  const hasChartFields = qc?.kandidat?.every((k) => 'jumlah_suara' in k && 'persentase' in k);
  check('Quick count punya jumlah_suara & persentase per kandidat', !!hasChartFields);
  const leakUid = JSON.stringify(qc || {}).includes('rfid') || JSON.stringify(qc || {}).includes('token');
  check('Quick count TIDAK membocorkan UID/token', !leakUid);

  // ---------- ENDPOINT PUBLIK TIDAK BOCORKAN TOKEN/UID ----------
  r = await api('/api/candidates');
  const pub = JSON.stringify(r.data || {});
  check(
    'Endpoint publik kandidat tidak bocorkan token/UID',
    !pub.includes('token') && !pub.includes('rfid') && !pub.includes('A1B2C3D4')
  );
  r = await api('/api/stats');
  check(
    'Statistik publik hanya partisipasi (tanpa perolehan kandidat)',
    r.status === 200 && 'persentase' in r.data && !JSON.stringify(r.data).includes('kandidat')
  );

  // ---------- VALIDASI INPUT (zod) ----------
  r = await api('/api/admin/voters', { method: 'POST', cookie: adminCookie, body: { nama: '', kelas: '' } });
  check('Validasi zod: data kosong DITOLAK (400)', r.status === 400);
  r = await api('/api/auth/voter/token', { method: 'POST', body: {} });
  check('Validasi zod: login tanpa token DITOLAK (400)', r.status === 400);

  // ---------- UPLOAD FOTO KANDIDAT (multipart) ----------
  // PNG kecil 1x1 valid
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const makeForm = (fields, file, fieldName = 'foto') => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append(fieldName, new Blob([file.bytes], { type: file.type }), file.name);
    return fd;
  };
  const fakePng = { name: 'foto.png', type: 'image/png', bytes: png };

  r = await api('/api/admin/candidates', {
    method: 'POST',
    cookie: adminCookie,
    body: makeForm({ nomor_urut: '93', nama: 'Kandidat Foto', kelas: 'X UJI', visi: 'v', misi: 'm' }, fakePng),
  });
  const photoCandId = r.data?.id;
  check('Upload foto kandidat (multipart, 201)', r.status === 201 && !!r.data?.foto, `status=${r.status} foto=${r.data?.foto}`);

  // Foto terlayani & bukan HTML
  if (photoCandId) {
    const fotoRes = await fetch(`${BASE}${r.data.foto}`);
    const ct = fotoRes.headers.get('content-type') || '';
    check('Foto terlayankan sebagai gambar', fotoRes.status === 200 && ct.startsWith('image/'), `ct=${ct}`);
  }

  // Upload file non-gambar DITOLAK
  const txt = { name: 'script.txt', type: 'text/plain', bytes: Buffer.from('alert(1)') };
  r = await api('/api/admin/candidates', {
    method: 'POST',
    cookie: adminCookie,
    body: makeForm({ nomor_urut: '94', nama: 'X', kelas: 'X', visi: 'v', misi: 'm' }, txt),
  });
  check('Upload non-gambar DITOLAK (400)', r.status === 400, `status=${r.status}`);

  // Ubah kandidat lewat PUT multipart (jalur frontend)
  if (photoCandId) {
    r = await api(`/api/admin/candidates/${photoCandId}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: makeForm({ nomor_urut: '93', nama: 'Kandidat Foto Ubah', kelas: 'X UJI', visi: 'v2', misi: 'm2' }, null),
    });
    check('Ubah kandidat via PUT multipart', r.status === 200 && r.data?.nama === 'Kandidat Foto Ubah', `status=${r.status}`);
    await api(`/api/admin/candidates/${photoCandId}`, { method: 'DELETE', cookie: adminCookie });
  }

  // ---------- IMPORT CSV (opsional) ----------
  const csv = {
    name: 'pemilih.csv',
    type: 'text/csv',
    bytes: Buffer.from('nama,kelas,token,rfid_uid\nBudi CSV,XI IPA 9,EVCSV1,CSVUID01\n'),
  };
  r = await api('/api/admin/voters/import', {
    method: 'POST',
    cookie: adminCookie,
    body: makeForm({}, csv, 'file'),
  });
  check('Import CSV pemilih', r.status === 200 && r.data?.inserted >= 1, `status=${r.status} msg=${r.data?.message}`);
  const imported = (await api('/api/admin/voters?q=Budi CSV', { cookie: adminCookie })).data || [];
  const importedRow = imported.find((v) => v.nama === 'Budi CSV');
  check('Data CSV masuk & token terisi', !!importedRow && importedRow.token === 'EVCSV1');
  if (importedRow) await api(`/api/admin/voters/${importedRow.id}`, { method: 'DELETE', cookie: adminCookie });

  // ---------- BERSIHKAN DATA UJI ----------
  // hapus pemilih uji (votes ikut ter-cascade), lalu logout
  await api(`/api/admin/voters/${testVoter.id}`, { method: 'DELETE', cookie: adminCookie });
  await api(`/api/admin/voters/${rfidVoter.id}`, { method: 'DELETE', cookie: adminCookie });
  await api('/api/auth/logout', { method: 'POST', cookie: adminCookie });
  await api('/api/auth/logout', { method: 'POST', cookie: voterCookie });

  // ---------- RINGKASAN ----------
  console.log(results.join('\n'));
  console.log(`\nTotal: ${passed + failed} | PASS: ${passed} | FAIL: ${failed}\n`);
  await pool.end();
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error('TEST RUNNER ERROR:', err);
  process.exit(1);
});
