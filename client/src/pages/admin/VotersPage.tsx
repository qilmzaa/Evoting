import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  KeyRound,
  Nfc,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import { useAdminRfid } from '../../context/AdminRfidContext';
import { api } from '../../lib/api';
import type { Voter } from '../../lib/types';

export default function VotersPage() {
  const [searchParams] = useSearchParams();
  const { registerScanHandler } = useAdminRfid();
  const [list, setList] = useState<Voter[]>([]);
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [filterKelas, setFilterKelas] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Voter | null>(null);
  const [form, setForm] = useState({ nama: '', kelas: '' });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [rfidTarget, setRfidTarget] = useState<Voter | null>(null);
  const [rfidValue, setRfidValue] = useState('');
  const [rfidError, setRfidError] = useState<string | null>(null);
  const [rfidSaving, setRfidSaving] = useState(false);
  const rfidRef = useRef<HTMLInputElement>(null);
  const rfidSavingRef = useRef(false);

  const importRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (filterKelas) params.set('kelas', filterKelas);
    if (filterStatus) params.set('status', filterStatus);
    api
      .get<Voter[]>(`/admin/voters?${params.toString()}`)
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, filterKelas, filterStatus]);

  useEffect(() => {
    const query = searchParams.get('q');
    if (query !== null) setQ(query);
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce pencarian
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    api
      .get<string[]>('/admin/voters/kelas')
      .then(setKelasList)
      .catch(() => {});
  }, []);

  // Autofokus input RFID + auto-submit saat Enter (scan keyboard-wedge)
  useEffect(() => {
    if (rfidTarget) {
      setRfidValue('');
      setRfidError(null);
      setTimeout(() => rfidRef.current?.focus(), 120);
    }
  }, [rfidTarget]);

  const registerRfid = useCallback(
    async (target: Voter, rawUid: string) => {
      const uid = rawUid.trim().toUpperCase();
      if (!uid) {
        setRfidError('UID RFID wajib diisi.');
        return;
      }
      if (rfidSavingRef.current) return;
      setRfidValue(uid);
      rfidSavingRef.current = true;
      setRfidSaving(true);
      setRfidError(null);
      try {
        await api.post(`/admin/voters/${target.id}/rfid`, { uid });
        setSuccess(`UID ${uid} terdaftar untuk ${target.nama}.`);
        setRfidTarget(null);
        load();
      } catch (err) {
        setRfidError(err instanceof Error ? err.message : 'Gagal mendaftarkan UID.');
        rfidRef.current?.focus();
        rfidRef.current?.select();
      } finally {
        rfidSavingRef.current = false;
        setRfidSaving(false);
      }
    },
    [load],
  );

  useEffect(() => {
    if (!rfidTarget) return;
    return registerScanHandler((uid) => registerRfid(rfidTarget, uid));
  }, [registerRfid, registerScanHandler, rfidTarget]);

  function openAdd() {
    setEditing(null);
    setForm({ nama: '', kelas: '' });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(v: Voter) {
    setEditing(v);
    setForm({ nama: v.nama, kelas: v.kelas });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await api.put(`/admin/voters/${editing.id}`, form);
        setSuccess('Data pemilih diperbarui.');
      } else {
        const created = await api.post<Voter>('/admin/voters', form);
        setSuccess(`Pemilih ditambahkan. Token: ${created.token}`);
      }
      setModalOpen(false);
      load();
      api.get<string[]>('/admin/voters/kelas').then(setKelasList).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  }

  async function regenerate(v: Voter) {
    if (!window.confirm(`Buat ulang token untuk "${v.nama}"? Token lama tidak berlaku.`)) return;
    setBusyId(v.id);
    setError(null);
    try {
      const r = await api.post<{ token: string }>(`/admin/voters/${v.id}/token`);
      setSuccess(`Token baru ${v.nama}: ${r.token}`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat ulang token.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(v: Voter) {
    if (!window.confirm(`Hapus pemilih "${v.nama}"? Suara (jika ada) ikut terhapus.`)) return;
    setBusyId(v.id);
    setError(null);
    try {
      await api.del(`/admin/voters/${v.id}`);
      setSuccess('Pemilih dihapus.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pemilih.');
    } finally {
      setBusyId(null);
    }
  }

  async function saveRfid(e: React.FormEvent) {
    e.preventDefault();
    if (!rfidTarget || rfidSaving) return;
    await registerRfid(rfidTarget, rfidValue);
  }

  async function clearRfid(v: Voter) {
    if (!window.confirm(`Hapus UID RFID "${v.rfid_uid}" dari ${v.nama}?`)) return;
    setBusyId(v.id);
    try {
      await api.del(`/admin/voters/${v.id}/rfid`);
      setSuccess('UID RFID dihapus.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus UID.');
    } finally {
      setBusyId(null);
    }
  }

  async function importCsv(file: File) {
    if (!file) return;
    setImporting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post<{ message: string }>('/admin/voters/import', fd);
      setSuccess(r.message);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor CSV.');
    } finally {
      setImporting(false);
      if (importRef.current) importRef.current.value = '';
    }
  }

  if (loading && !list.length) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Memuat pemilih…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy dark:text-white">Manajemen Pemilih</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {list.length} pemilih ditampilkan — token unik otomatis &amp; pendaftaran RFID.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/cetak-token" className="btn-ghost">
              <Printer size={16} /> Cetak Token
            </Link>
            <label className={`btn-ghost cursor-pointer ${importing ? 'opacity-60' : ''}`}>
              {importing ? <Spinner size="sm" /> : <Upload size={16} />} Import CSV
              <input
                ref={importRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                disabled={importing}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importCsv(f);
                }}
              />
            </label>
            <button onClick={openAdd} className="btn-primary">
              <Plus size={17} /> Tambah Pemilih
            </button>
          </div>
        </div>
      </Reveal>

      {error && !modalOpen && !rfidTarget && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert variant="success" onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Filter */}
      <Reveal>
        <div className="grid gap-3 rounded-3xl bg-white p-4 shadow-soft dark:bg-navy-800 sm:grid-cols-3">
          <div className="relative sm:col-span-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input !pl-11"
              placeholder="Cari nama / kelas / token…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Cari pemilih"
            />
          </div>
          <select
            className="input"
            value={filterKelas}
            onChange={(e) => setFilterKelas(e.target.value)}
            aria-label="Filter kelas"
          >
            <option value="">Semua Kelas</option>
            {kelasList.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter status memilih"
          >
            <option value="">Semua Status</option>
            <option value="0">Belum Memilih</option>
            <option value="1">Sudah Memilih</option>
          </select>
        </div>
      </Reveal>

      {/* Tabel */}
      <Reveal>
        <div className="overflow-hidden rounded-3xl bg-white shadow-soft dark:bg-navy-800">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 bg-lightbg/70 text-xs uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                  <th className="px-5 py-4 font-bold">Nama</th>
                  <th className="px-5 py-4 font-bold">Kelas</th>
                  <th className="px-5 py-4 font-bold">Token</th>
                  <th className="px-5 py-4 font-bold">RFID UID</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.map((v) => (
                  <tr
                    key={v.id}
                    className="border-b border-navy/5 transition last:border-0 hover:bg-brand/5 dark:border-white/5 dark:hover:bg-white/5"
                  >
                    <td className="px-5 py-4 font-semibold text-navy dark:text-white">{v.nama}</td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{v.kelas}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-brand dark:bg-cyanx/10 dark:text-cyanx">
                        {v.token}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {v.rfid_uid ? (
                        <button
                          onClick={() => clearRfid(v)}
                          title="Klik untuk menghapus UID"
                          className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-600 transition hover:bg-red-100 hover:text-red-600 dark:bg-white/10 dark:text-slate-300"
                        >
                          {v.rfid_uid}
                        </button>
                      ) : (
                        <span className="text-xs italic text-slate-400">— belum terdaftar</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          v.status_memilih
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            v.status_memilih ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {v.status_memilih ? 'Sudah memilih' : 'Belum memilih'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setRfidTarget(v)}
                          title="Daftarkan UID RFID"
                          className="grid h-9 w-9 place-items-center rounded-xl bg-cyanx/15 text-sky-600 transition hover:bg-sky-500 hover:text-white dark:text-cyanx"
                        >
                          <Nfc size={15} />
                        </button>
                        <button
                          onClick={() => regenerate(v)}
                          disabled={busyId === v.id}
                          title="Buat ulang token"
                          className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-600 transition hover:bg-amber-500 hover:text-white disabled:opacity-50 dark:bg-amber-500/15"
                        >
                          {busyId === v.id ? <Spinner size="sm" /> : <RefreshCw size={15} />}
                        </button>
                        <button
                          onClick={() => openEdit(v)}
                          title="Ubah"
                          className="grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-brand transition hover:bg-brand hover:text-white dark:bg-white/10 dark:text-cyanx"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(v)}
                          disabled={busyId === v.id}
                          title="Hapus"
                          className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:bg-red-500/10"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!list.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      Tidak ada pemilih yang cocok dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>

      {/* Modal tambah/ubah pemilih */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Pemilih' : 'Tambah Pemilih'}
      >
        <form onSubmit={save} className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}
          <div>
            <label htmlFor="v-nama" className="label">
              Nama Lengkap
            </label>
            <input
              id="v-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="v-kelas" className="label">
              Kelas
            </label>
            <input
              id="v-kelas"
              className="input"
              placeholder="XI IPA 1"
              value={form.kelas}
              onChange={(e) => setForm({ ...form, kelas: e.target.value })}
              required
            />
          </div>
          {!editing && (
            <p className="rounded-2xl bg-lightbg p-3.5 text-xs text-slate-500 dark:bg-navy-700/50 dark:text-slate-400">
              <KeyRound size={13} className="mr-1.5 inline" />
              Token 6 karakter (tanpa karakter ambigu) dibuat otomatis dan ditampilkan setelah
              disimpan.
            </p>
          )}
          <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <Spinner size="sm" /> : null}
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="btn-ghost sm:flex-none"
            >
              Batal
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal pendaftaran RFID (scan langsung) */}
      <Modal
        open={!!rfidTarget}
        onClose={() => !rfidSaving && setRfidTarget(null)}
        title="Pendaftaran RFID"
      >
        {rfidTarget && (
          <form onSubmit={saveRfid} className="space-y-4">
            <div className="rounded-2xl bg-lightbg p-4 text-center dark:bg-navy-700/50">
              <p className="text-sm font-bold text-navy dark:text-white">{rfidTarget.nama}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{rfidTarget.kelas}</p>
              <p className="mt-1 text-xs text-slate-400">
                UID saat ini:{' '}
                <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                  {rfidTarget.rfid_uid || 'belum ada'}
                </span>
              </p>
            </div>

            {rfidError && <Alert variant="error">{rfidError}</Alert>}

            <div>
              <label htmlFor="rfid-uid" className="label">
                UID Kartu RFID
              </label>
              <input
                id="rfid-uid"
                ref={rfidRef}
                className="input text-center font-mono text-base font-bold uppercase tracking-widest"
                placeholder="A1B2C3D4"
                value={rfidValue}
                onChange={(e) => setRfidValue(e.target.value)}
                maxLength={64}
                autoComplete="off"
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Arahkan reader ke kolom ini dan tempelkan kartu — UID terisi otomatis lalu tekan
                Enter. <span className="font-semibold">Ketik UID manual jika reader tidak ada.</span>
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
              <button type="submit" disabled={rfidSaving} className="btn-primary flex-1">
                {rfidSaving ? <Spinner size="sm" /> : <Nfc size={16} />}
                {rfidSaving ? 'Menyimpan…' : 'Daftarkan UID'}
              </button>
              <button
                type="button"
                onClick={() => setRfidTarget(null)}
                disabled={rfidSaving}
                className="btn-ghost sm:flex-none"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
