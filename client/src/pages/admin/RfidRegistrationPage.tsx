import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Nfc, Search } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import { useAdminRfid } from '../../context/AdminRfidContext';
import { api } from '../../lib/api';
import type { Voter } from '../../lib/types';

interface Toast {
  kind: 'success' | 'error';
  message: string;
}

function normalizeUid(uid: string) {
  return uid.trim().toUpperCase();
}

export default function RfidRegistrationPage() {
  const { registerScanHandler, scanPulse } = useAdminRfid();
  const [voters, setVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [manualUid, setManualUid] = useState('');
  const [saving, setSaving] = useState(false);
  const votersRef = useRef<Voter[]>([]);
  const selectedIdRef = useRef('');
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const loaded = await api.get<Voter[]>('/admin/voters');
      setVoters(loaded);
      votersRef.current = loaded;
      const firstWithoutCard = loaded.find((voter) => !voter.rfid_uid);
      setSelectedId((current) => {
        const next = current || (firstWithoutCard ? String(firstWithoutCard.id) : '');
        selectedIdRef.current = next;
        return next;
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Gagal memuat data pemilih.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const available = useMemo(
    () =>
      voters.filter(
        (voter) =>
          !voter.rfid_uid &&
          `${voter.nama} ${voter.kelas}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
      ),
    [query, voters],
  );
  const registeredCount = voters.filter((voter) => Boolean(voter.rfid_uid)).length;

  const processScan = useCallback(async (rawUid: string) => {
    const uid = normalizeUid(rawUid);
    if (!uid) {
      setToast({ kind: 'error', message: 'UID RFID wajib diisi.' });
      return;
    }
    setManualUid(uid);
    if (savingRef.current) {
      setToast({ kind: 'error', message: 'Pendaftaran sebelumnya masih diproses.' });
      return;
    }

    const voterId = Number(selectedIdRef.current);
    const selected = votersRef.current.find((voter) => voter.id === voterId && !voter.rfid_uid);
    if (!selected) {
      setToast({ kind: 'error', message: 'Pilih pemilih yang belum memiliki kartu RFID.' });
      return;
    }

    const duplicate = votersRef.current.find(
      (voter) => voter.id !== selected.id && normalizeUid(voter.rfid_uid ?? '') === uid,
    );
    if (duplicate) {
      setToast({ kind: 'error', message: `UID ini sudah dipakai oleh ${duplicate.nama}.` });
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await api.post(`/admin/voters/${selected.id}/rfid`, { uid });
      const updatedList = votersRef.current.map((voter) =>
        voter.id === selected.id ? { ...voter, rfid_uid: uid } : voter,
      );
      votersRef.current = updatedList;
      setVoters(updatedList);
      const next = updatedList.find((voter) => !voter.rfid_uid);
      const nextId = next ? String(next.id) : '';
      setQuery('');
      selectedIdRef.current = nextId;
      setSelectedId(nextId);
      setManualUid('');
      setToast({ kind: 'success', message: `Kartu berhasil didaftarkan untuk ${selected.nama} (${selected.kelas}).` });
    } catch (scanError) {
      setToast({
        kind: 'error',
        message: scanError instanceof Error ? scanError.message : 'Gagal mendaftarkan kartu.',
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    return registerScanHandler(processScan);
  }, [loading, processScan, registerScanHandler]);

  function chooseVoter(id: string) {
    selectedIdRef.current = id;
    setSelectedId(id);
  }

  function searchVoters(value: string) {
    setQuery(value);
    const normalized = value.trim().toLocaleLowerCase();
    const first = votersRef.current.find(
      (voter) =>
        !voter.rfid_uid &&
        `${voter.nama} ${voter.kelas}`.toLocaleLowerCase().includes(normalized),
    );
    chooseVoter(first ? String(first.id) : '');
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void processScan(manualUid);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Memuat pemilih…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {toast && (
        <div
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`fixed right-4 top-20 z-[60] flex max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lift ${
            toast.kind === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.kind === 'success' ? <CheckCircle2 size={18} /> : null}
          <span>{toast.message}</span>
        </div>
      )}

      <Reveal>
        <div>
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">Pendaftaran RFID</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Daftarkan kartu ke pemilih yang belum memilikinya. Scanner aktif selama halaman ini terbuka.
          </p>
        </div>
      </Reveal>

      {error && <Alert variant="error">{error}</Alert>}

      <Reveal>
        <section className="rounded-3xl bg-white p-5 shadow-soft dark:bg-navy-800 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-navy dark:text-white">Status pendaftaran</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {registeredCount}/{voters.length} terdaftar
              </p>
            </div>
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                scanPulse
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-cyanx/10 text-sky-700 dark:text-cyanx'
              }`}
              role="status"
            >
              <span className={`h-2 w-2 rounded-full bg-emerald-500 ${scanPulse ? 'animate-ping' : 'animate-pulse'}`} />
              <Nfc size={14} /> Menunggu kartu
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand to-cyanx transition-all"
              style={{ width: `${voters.length ? (registeredCount / voters.length) * 100 : 0}%` }}
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="voter-search" className="label">Cari pemilih tanpa kartu</label>
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="voter-search"
                  className="input !pl-11"
                  value={query}
                  onChange={(event) => searchVoters(event.target.value)}
                  placeholder="Nama atau kelas"
                  aria-label="Cari pemilih yang belum memiliki kartu"
                />
              </div>
            </div>
            <div>
              <label htmlFor="voter-select" className="label">Pilih pemilih</label>
              <select
                id="voter-select"
                className="input"
                value={selectedId}
                onChange={(event) => chooseVoter(event.target.value)}
                disabled={!available.length}
              >
                {!available.length && <option value="">Tidak ada pemilih yang cocok</option>}
                {available.map((voter) => (
                  <option key={voter.id} value={voter.id}>
                    {voter.nama} — {voter.kelas}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-dashed border-brand/30 bg-brand/5 p-5 text-center dark:border-cyanx/20 dark:bg-cyanx/5">
            <Nfc size={34} className="mx-auto text-brand dark:text-cyanx" aria-hidden="true" />
            <p className="mt-2 font-bold text-navy dark:text-white">
              {saving ? 'Mendaftarkan kartu…' : 'Tempelkan kartu RFID pada reader'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Setelah berhasil, sistem otomatis memilih pemilih berikutnya yang belum memiliki kartu.
            </p>
          </div>

          <form onSubmit={submitManual} className="mt-5 space-y-2">
            <label htmlFor="simulate-rfid" className="label">Simulasi scan</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="simulate-rfid"
                className="input flex-1 font-mono uppercase"
                value={manualUid}
                onChange={(event) => setManualUid(event.target.value)}
                placeholder="Ketik UID lalu tekan Enter"
                maxLength={64}
                autoComplete="off"
              />
              <button type="submit" className="btn-primary" disabled={saving || !manualUid.trim()}>
                Daftarkan
              </button>
            </div>
          </form>
        </section>
      </Reveal>
    </div>
  );
}
