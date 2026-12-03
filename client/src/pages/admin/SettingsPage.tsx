import { useCallback, useEffect, useState } from 'react';
import { Lock, LockOpen, Settings2, Users } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import { api } from '../../lib/api';
import type { Candidate, StatusPemilihan } from '../../lib/types';

/** Pengaturan: buka/tutup pemilihan (dengan syarat minimal 3 kandidat). */
export default function SettingsPage() {
  const [status, setStatus] = useState<StatusPemilihan | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api.get<{ status_pemilihan: StatusPemilihan }>('/admin/settings'),
      api.get<Candidate[]>('/admin/candidates'),
    ])
      .then(([s, c]) => {
        setStatus(s.status_pemilihan);
        setCandidates(c);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  async function toggle(action: 'buka' | 'tutup') {
    if (busy) return;
    const msg =
      action === 'buka'
        ? 'Buka pemilihan? Pemilih akan langsung dapat memberikan suara.'
        : 'Tutup pemilihan? Pemilih tidak dapat memilih lagi dan quick count terbuka.';
    if (!window.confirm(msg)) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const r = await api.post<{ status_pemilihan: StatusPemilihan; message: string }>(
        '/admin/settings/toggle',
        { action }
      );
      setStatus(r.status_pemilihan);
      setSuccess(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Memuat pengaturan…" />
      </div>
    );
  }

  const opened = status === 'dibuka';
  const enough = candidates.length >= 3;

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">Pengaturan Pemilihan</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Atur jendela waktu pemilihan berlangsung.
          </p>
        </div>
      </Reveal>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert variant="success" onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <div className="h-full rounded-3xl bg-white p-6 shadow-soft dark:bg-navy-800">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand dark:bg-cyanx/10 dark:text-cyanx">
              <Settings2 size={22} />
            </span>
            <h2 className="mt-4 text-lg font-bold text-navy dark:text-white">Status Saat Ini</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Pemilihan saat ini{' '}
              <span
                className={`font-extrabold ${opened ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'}`}
              >
                {opened ? 'DIBUKA' : 'DITUTUP'}
              </span>
              . {opened ? 'Pemilih dapat memberikan suara.' : 'Pemilih belum dapat memberikan suara.'}
            </p>

            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-lightbg p-4 dark:bg-navy-700/50">
              <Users size={18} className="text-brand dark:text-cyanx" />
              <p className="text-sm font-semibold text-navy dark:text-white">
                {candidates.length} kandidat terdaftar
              </p>
              <span
                className={`ml-auto rounded-full px-2.5 py-1 text-xs font-bold ${
                  enough
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300'
                }`}
              >
                {enough ? 'Syarat terpenuhi' : 'Kurang dari 3'}
              </span>
            </div>

            <button
              onClick={() => toggle(opened ? 'tutup' : 'buka')}
              disabled={busy || (!opened && !enough)}
              className={`mt-5 w-full py-3.5 ${
                opened
                  ? 'btn bg-navy text-white hover:bg-navy-700 dark:bg-white dark:text-navy-900'
                  : 'btn-primary'
              }`}
            >
              {busy ? (
                <Spinner size="sm" />
              ) : opened ? (
                <Lock size={17} />
              ) : (
                <LockOpen size={17} />
              )}
              {busy ? 'Memproses…' : opened ? 'Tutup Pemilihan' : 'Buka Pemilihan'}
            </button>

            {!opened && !enough && (
              <p className="mt-3 text-center text-xs font-semibold text-red-500">
                Pemilihan hanya bisa dibuka jika kandidat minimal 3.
              </p>
            )}
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="h-full rounded-3xl bg-gradient-to-br from-navy-900 to-navy-700 p-6 text-white shadow-lift">
            <h2 className="text-lg font-bold">Alur yang Disarankan</h2>
            <ol className="mt-4 space-y-4">
              {[
                'Lengkapi minimal 3 kandidat beserta foto & visi misi.',
                'Tambahkan seluruh pemilih — token dibuat otomatis.',
                'Daftarkan UID RFID tiap pemilih (opsional).',
                'Cetak daftar token dan bagikan kepada pemilih.',
                'Buka pemilihan, pantau partisipasi di dashboard.',
                'Tutup pemilihan, lalu lihat Quick Count.',
              ].map((step, i) => (
                <li key={i} className="flex gap-3 text-sm text-white/80">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-extrabold text-cyanx">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="mt-6 rounded-2xl bg-white/10 p-4 text-xs leading-relaxed text-white/70">
              Quick count hanya dapat diakses setelah pemilihan <strong>ditutup</strong> — dikunci
              oleh server, bukan sekadar menu tersembunyi.
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
