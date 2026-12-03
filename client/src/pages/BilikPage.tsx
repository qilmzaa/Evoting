import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Info, LogOut, ShieldAlert, X } from 'lucide-react';
import Logo from '../components/ui/Logo';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import Modal from '../components/ui/Modal';
import CandidateCard from '../components/candidate/CandidateCard';
import CandidateDetailModal from '../components/candidate/CandidateDetailModal';
import ThemeToggle from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { Candidate, StatusPemilihan } from '../lib/types';

export default function BilikPage() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { voter, logout } = useAuth();

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [status, setStatus] = useState<StatusPemilihan | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [detail, setDetail] = useState<Candidate | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const load = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([
        api.get<Candidate[]>('/voting/candidates'),
        api.get<{ status_pemilihan: StatusPemilihan }>('/status'),
      ]);
      setCandidates(c);
      setStatus(s.status_pemilihan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Logout otomatis setelah suara tersimpan
  useEffect(() => {
    if (!done) return;
    if (countdown <= 0) {
      logout().then(() => navigate('/', { replace: true }));
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [done, countdown, logout, navigate]);

  const opened = status === 'dibuka';

  async function confirmVote() {
    if (!selected || submitting) return;
    setSubmitting(true); // mencegah klik ganda di UI
    setError(null);
    try {
      await api.post('/voting/vote', { candidate_id: selected.id });
      setConfirmOpen(false);
      setDone(true);
    } catch (err) {
      setConfirmOpen(false);
      setError(err instanceof Error ? err.message : 'Gagal menyimpan suara.');
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- HALAMAN TERIMA KASIH ----------
  if (done) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-lightbg px-4 dark:bg-navy-900">
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lift dark:bg-navy-800"
        >
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckCircle2 size={40} />
          </span>
          <h1 className="mt-6 text-2xl font-extrabold text-navy dark:text-white">
            Terima Kasih!
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Suara Anda telah tersimpan dengan aman. Hak pilih Anda kini telah digunakan — sesi akan
            berakhir otomatis dalam{' '}
            <span className="font-bold text-brand dark:text-cyanx">{countdown} detik</span>.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
            <ShieldAlert size={14} /> Satu pemilih hanya boleh memilih sekali
          </div>
          <button
            onClick={() => logout().then(() => navigate('/', { replace: true }))}
            className="btn-primary mt-6 w-full"
          >
            <LogOut size={16} /> Keluar Sekarang
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lightbg dark:bg-navy-900">
      {/* Header bilik */}
      <header className="sticky top-0 z-30 border-b border-navy/10 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-navy-900/85">
        <div className="container-x flex h-20 items-center justify-between gap-4">
          <Logo />
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold text-navy dark:text-white">{voter?.nama}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{voter?.kelas}</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold sm:inline-flex ${
                opened
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${opened ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              {opened ? 'Dibuka' : 'Ditutup'}
            </span>
            <ThemeToggle />
            <button
              onClick={() => logout().then(() => navigate('/masuk', { replace: true }))}
              className="btn-ghost !px-3.5 !py-2.5"
              aria-label="Keluar"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="container-x py-10">
        <div className="mx-auto max-w-4xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand dark:text-cyanx">
            Bilik Suara Digital
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl dark:text-white">
            Pilih Satu Kandidat
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Selamat datang, <span className="font-bold text-navy dark:text-white">{voter?.nama}</span>!
            Tinjau visi &amp; misi, lalu tentukan pilihan Anda.
          </p>
        </div>

        {/* Pemilihan ditutup */}
        {status !== null && !opened && (
          <div className="mx-auto mt-8 max-w-2xl">
            <Alert variant="info">
              <strong>Pemilihan sedang ditutup.</strong> Anda dapat melihat daftar kandidat, tetapi
              fungsi voting dinonaktifkan sampai panitia membuka pemilihan kembali.
            </Alert>
          </div>
        )}

        {error && (
          <div className="mx-auto mt-8 max-w-2xl">
            <Alert variant="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner label="Memuat kandidat…" />
          </div>
        ) : (
          <div className="mx-auto mt-9 grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((c, i) => (
              <motion.div
                key={c.id}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.45, ease: 'easeOut' }}
              >
                <CandidateCard
                  candidate={c}
                  selected={selected?.id === c.id}
                  disabled={!opened}
                  onSelect={() => {
                    setSelected(c);
                    setConfirmOpen(true);
                  }}
                  onDetail={() => setDetail(c)}
                />
              </motion.div>
            ))}
            {!candidates.length && (
              <div className="col-span-full rounded-3xl border border-dashed border-navy/20 bg-white p-10 text-center text-slate-500 dark:border-white/15 dark:bg-navy-800">
                Belum ada kandidat terdaftar.
              </div>
            )}
          </div>
        )}

        {/* Pilihan aktif */}
        {selected && opened && !confirmOpen && (
          <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy px-6 py-5 text-white shadow-lift">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="text-cyanx" />
              <div>
                <p className="text-sm font-bold">Pilihan Anda</p>
                <p className="text-xs text-white/70">
                  #{selected.nomor_urut} {selected.nama} — {selected.kelas}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setSelected(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold transition hover:bg-white/20"
            >
              <X size={14} /> Batalkan Pilihan
            </button>
          </div>
        )}
      </main>

      {/* Modal konfirmasi */}
      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Konfirmasi Pilihan"
      >
        {selected && (
          <div>
            <div className="rounded-2xl bg-lightbg p-4 text-center dark:bg-navy-700/50">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Kandidat Nomor {selected.nomor_urut}
              </p>
              <p className="mt-1 text-lg font-extrabold text-navy dark:text-white">{selected.nama}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selected.kelas}</p>
            </div>
            <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-300">
              Setelah dikonfirmasi, suara tidak dapat diubah dan Anda tidak dapat memilih lagi.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                onClick={confirmVote}
                disabled={submitting}
                className="btn-primary w-full py-3.5"
              >
                {submitting ? <Spinner size="sm" /> : <CheckCircle2 size={17} />}
                {submitting ? 'Menyimpan…' : 'Ya, Saya Yakin'}
              </button>
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="btn-ghost w-full"
              >
                Batal
              </button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
              <Info size={13} /> Identitas diambil dari sesi — bukan dari perangkat Anda.
            </p>
          </div>
        )}
      </Modal>

      <CandidateDetailModal candidate={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
