import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  Nfc,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import CandidateDetailModal from '../../components/candidate/CandidateDetailModal';
import { useAdminRfid } from '../../context/AdminRfidContext';
import { api } from '../../lib/api';
import type { Candidate } from '../../lib/types';
import { useNavigate } from 'react-router-dom';

interface FormState {
  nomor_urut: string;
  nama: string;
  kelas: string;
  visi: string;
  misi: string;
}

interface Toast {
  kind: 'success' | 'error';
  message: string;
}

const empty: FormState = { nomor_urut: '', nama: '', kelas: '', visi: '', misi: '' };
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

function sortCandidates(candidates: Candidate[]) {
  return [...candidates].sort((a, b) => a.nomor_urut - b.nomor_urut);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function CandidatesPage() {
  const navigate = useNavigate();
  const { registerScanHandler } = useAdminRfid();
  const [list, setList] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [detail, setDetail] = useState<Candidate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [scanCandidateEnabled, setScanCandidateEnabled] = useState(false);
  const [scannedVoterId, setScannedVoterId] = useState<number | null>(null);
  const [candidateScanError, setCandidateScanError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setPageError(null);
      setList(sortCandidates(await api.get<Candidate[]>('/admin/candidates')));
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Gagal memuat kandidat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function openAdd() {
    const nextNumber = list.length ? Math.max(...list.map((candidate) => candidate.nomor_urut)) + 1 : 1;
    setEditing(null);
    setForm({ ...empty, nomor_urut: String(nextNumber) });
    setFile(null);
    setPreview(null);
    setRemovePhoto(false);
    setFormError(null);
    setScanCandidateEnabled(false);
    setScannedVoterId(null);
    setCandidateScanError(null);
    setModalOpen(true);
  }

  function openEdit(candidate: Candidate) {
    setEditing(candidate);
    setForm({
      nomor_urut: String(candidate.nomor_urut),
      nama: candidate.nama,
      kelas: candidate.kelas,
      visi: candidate.visi,
      misi: candidate.misi,
    });
    setFile(null);
    setPreview(candidate.foto);
    setRemovePhoto(false);
    setFormError(null);
    setScanCandidateEnabled(false);
    setScannedVoterId(candidate.pemilih_id ?? null);
    setCandidateScanError(null);
    setModalOpen(true);
  }

  const lookupCandidate = useCallback(
    async (uid: string) => {
      try {
        const result = await api.get<{
          found: boolean;
          voter?: { id: number; nama: string; kelas: string; status_memilih: 0 | 1 };
        }>(`/admin/rfid/lookup?uid=${encodeURIComponent(uid)}`);
        if (!result.found || !result.voter) {
          setCandidateScanError('Kartu belum terdaftar sebagai pemilih.');
          return;
        }
        const voter = result.voter;
        const matchingName = voter.nama.trim().toLocaleLowerCase();
        const matchingClass = voter.kelas.trim().toLocaleLowerCase();
        const duplicate = list.some(
          (candidate) =>
            candidate.pemilih_id === voter.id ||
            (candidate.nama.trim().toLocaleLowerCase() === matchingName &&
              candidate.kelas.trim().toLocaleLowerCase() === matchingClass),
        );
        if (duplicate) {
          setCandidateScanError('Siswa ini sudah terdaftar sebagai kandidat.');
          return;
        }
        setScannedVoterId(voter.id);
        setForm((current) => ({ ...current, nama: voter.nama, kelas: voter.kelas }));
        setCandidateScanError(null);
        setToast({ kind: 'success', message: `Data ${voter.nama} (${voter.kelas}) terisi dari pemilih.` });
      } catch (error) {
        setCandidateScanError(error instanceof Error ? error.message : 'Gagal mencari UID RFID.');
      }
    },
    [list],
  );

  useEffect(() => {
    if (!modalOpen || editing || !scanCandidateEnabled) return;
    return registerScanHandler(lookupCandidate);
  }, [editing, lookupCandidate, modalOpen, registerScanHandler, scanCandidateEnabled]);

  function onPickFile(selected: File | null) {
    if (!selected) return;
    if (!allowedTypes.includes(selected.type)) {
      setToast({ kind: 'error', message: 'Format foto harus JPG, PNG, atau WEBP.' });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setToast({ kind: 'error', message: 'Ukuran foto maksimal 2 MB.' });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setRemovePhoto(false);
    setFormError(null);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    onPickFile(event.dataTransfer.files[0] ?? null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const number = Number(form.nomor_urut);
    if (list.some((candidate) => candidate.nomor_urut === number && candidate.id !== editing?.id)) {
      const message = `Nomor urut ${number} sudah dipakai kandidat lain.`;
      setFormError(message);
      setToast({ kind: 'error', message });
      return;
    }
    if (
      scannedVoterId !== null &&
      list.some((candidate) => candidate.pemilih_id === scannedVoterId && candidate.id !== editing?.id)
    ) {
      const message = 'Siswa ini sudah terdaftar sebagai kandidat.';
      setFormError(message);
      setToast({ kind: 'error', message });
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const body = new FormData();
      body.append('nomor_urut', form.nomor_urut);
      body.append('nama', form.nama.trim());
      body.append('kelas', form.kelas.trim());
      body.append('visi', form.visi.trim());
      body.append('misi', form.misi.trim());
      if (scannedVoterId !== null && !editing) body.append('pemilih_id', String(scannedVoterId));
      if (file) body.append('foto', file);
      if (removePhoto) body.append('hapus_foto', 'true');

      const saved = editing
        ? await api.put<Candidate>(`/admin/candidates/${editing.id}`, body)
        : await api.post<Candidate>('/admin/candidates', body);
      setList((current) =>
        sortCandidates([...current.filter((candidate) => candidate.id !== saved.id), saved]),
      );
      setModalOpen(false);
      setToast({
        kind: 'success',
        message: editing ? 'Kandidat berhasil diperbarui.' : 'Kandidat berhasil ditambahkan.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan kandidat.';
      setFormError(message);
      setToast({ kind: 'error', message });
    } finally {
      setSaving(false);
    }
  }

  async function removeCandidate() {
    if (!deleteTarget || deleting || Number(deleteTarget.jumlah_suara ?? 0) > 0) return;
    setDeleting(true);
    try {
      await api.del(`/admin/candidates/${deleteTarget.id}`);
      setList((current) => current.filter((candidate) => candidate.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast({ kind: 'success', message: 'Kandidat berhasil dihapus.' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus kandidat.';
      setToast({ kind: 'error', message });
    } finally {
      setDeleting(false);
    }
  }

  const missionItems = (mission: string) =>
    mission
      .split('\n')
      .map((item) => item.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, ''))
      .filter(Boolean);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`fixed right-4 top-20 z-[60] flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lift ${
            toast.kind === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-red-600 text-white'
          }`}
        >
          {toast.kind === 'success' ? <Check size={18} /> : <X size={18} />}
          <span>{toast.message}</span>
          <button
            type="button"
            className="ml-1 rounded p-0.5 hover:bg-white/15"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-navy dark:text-white">Manajemen Kandidat</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {list.length} kandidat terdaftar
            </p>
            {list.length < 3 && (
              <p className="mt-2 inline-flex rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">
                Tambahkan minimal {3 - list.length} kandidat lagi untuk membuka pemilihan.
              </p>
            )}
          </div>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus size={17} /> Tambah Kandidat
          </button>
        </div>
      </Reveal>

      {pageError && (
        <Alert variant="error" onClose={() => setPageError(null)}>
          {pageError}
        </Alert>
      )}

      {loading ? (
        <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl bg-white shadow-soft dark:bg-navy-800"
              aria-hidden="true"
            >
              <div className="aspect-[4/3] animate-pulse bg-slate-200 dark:bg-navy-700" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-navy-700" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-navy-700" />
                <div className="h-16 animate-pulse rounded bg-slate-100 dark:bg-navy-700/70" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          {!list.length && (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-white/15 dark:bg-navy-800">
              <ImagePlus className="mx-auto text-brand" size={34} aria-hidden="true" />
              <h2 className="mt-3 font-bold text-navy dark:text-white">Belum ada kandidat</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Tambahkan kandidat pertama untuk mulai mengatur pemilihan.
              </p>
              <button type="button" onClick={openAdd} className="btn-primary mt-4">
                <Plus size={17} /> Tambah Kandidat
              </button>
            </div>
          )}

          {list.map((candidate, index) => {
            const missions = missionItems(candidate.misi);
            const hasVotes = Number(candidate.jumlah_suara ?? 0) > 0;
            return (
              <Reveal key={candidate.id} delay={index * 0.04} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lift dark:bg-navy-800">
                  <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-brand via-blue-500 to-cyanx">
                    {candidate.foto ? (
                      <img
                        src={candidate.foto}
                        alt={`Foto ${candidate.nama}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brand via-blue-500 to-cyanx text-5xl font-extrabold text-white">
                        {initials(candidate.nama)}
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-navy/75 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                      No. {candidate.nomor_urut}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="truncate text-lg font-bold text-navy dark:text-white" title={candidate.nama}>
                      {candidate.nama}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{candidate.kelas}</p>

                    <div className="mt-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Visi
                      </h3>
                      <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {candidate.visi}
                      </p>
                    </div>

                    <div className="mt-3">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Misi
                      </h3>
                      <ul className="mt-1 line-clamp-3 min-h-[3.75rem] list-inside list-disc space-y-0.5 overflow-hidden text-sm leading-5 text-slate-700 dark:text-slate-300">
                        {missions.map((mission, itemIndex) => (
                          <li key={`${candidate.id}-mission-${itemIndex}`}>{mission}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetail(candidate)}
                      className="mt-2 self-start text-xs font-bold text-brand underline-offset-2 hover:underline dark:text-cyanx"
                    >
                      Lihat selengkapnya
                    </button>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {Number(candidate.jumlah_suara ?? 0)} suara
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(candidate)}
                          aria-label={`Ubah ${candidate.nama}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold text-brand transition hover:bg-brand hover:text-white dark:bg-white/10 dark:text-cyanx"
                        >
                          <Pencil size={14} /> Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(candidate)}
                          disabled={hasVotes}
                          title={hasVotes ? 'Kandidat sudah memiliki suara dan tidak dapat dihapus.' : undefined}
                          aria-label={
                            hasVotes
                              ? 'Kandidat sudah memiliki suara dan tidak dapat dihapus.'
                              : `Hapus ${candidate.nama}`
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-red-500/10"
                        >
                          <Trash2 size={14} /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}

          <button
            type="button"
            onClick={openAdd}
            className="flex h-full min-h-[400px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/70 p-6 text-center text-slate-500 transition hover:border-brand hover:bg-brand/5 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:border-white/20 dark:bg-navy-800/50 dark:text-slate-300 dark:hover:border-cyanx dark:hover:text-cyanx"
          >
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand/10 text-brand dark:bg-cyanx/10 dark:text-cyanx">
              <Plus size={32} />
            </span>
            <span className="mt-4 text-lg font-bold">Tambah Kandidat</span>
            <span className="mt-1 text-sm">Lengkapi daftar calon pemilih</span>
          </button>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Kandidat' : 'Tambah Kandidat'}
        wide
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="candidate-number" className="label">Nomor Urut</label>
              <input
                id="candidate-number"
                type="number"
                min={1}
                step={1}
                className="input"
                value={form.nomor_urut}
                onChange={(event) => setForm({ ...form, nomor_urut: event.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="candidate-class" className="label">Kelas</label>
              <input
                id="candidate-class"
                className="input"
                placeholder="XI IPA 1"
                value={form.kelas}
                onChange={(event) => setForm({ ...form, kelas: event.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="candidate-name" className="label">Nama Lengkap</label>
            <input
              id="candidate-name"
              className="input"
              value={form.nama}
              onChange={(event) => setForm({ ...form, nama: event.target.value })}
              required
            />
          </div>
          {!editing && (
            <div className="rounded-2xl border border-cyanx/20 bg-cyanx/5 p-4">
              <button
                type="button"
                onClick={() => {
                  setScanCandidateEnabled((active) => !active);
                  setCandidateScanError(null);
                }}
                aria-pressed={scanCandidateEnabled}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${
                  scanCandidateEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-brand shadow-sm dark:bg-navy-700 dark:text-cyanx'
                }`}
              >
                <Nfc size={17} />
                {scanCandidateEnabled ? 'Scan Kartu Siswa Aktif' : 'Scan Kartu Siswa'}
              </button>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Scan kartu pemilih untuk mengisi nama dan kelas. UID tidak disimpan pada data kandidat.
              </p>
              {scannedVoterId !== null && (
                <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Identitas pemilih terhubung ke kandidat ini.
                </p>
              )}
              {candidateScanError && (
                <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  <p>{candidateScanError}</p>
                  {candidateScanError.includes('belum terdaftar') && (
                    <button
                      type="button"
                      onClick={() => navigate('/admin/pemilih')}
                      className="mt-2 font-bold underline underline-offset-2"
                    >
                      Daftarkan sebagai pemilih dulu
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <div>
            <label htmlFor="candidate-vision" className="label">Visi</label>
            <textarea
              id="candidate-vision"
              rows={3}
              className="input resize-y"
              value={form.visi}
              onChange={(event) => setForm({ ...form, visi: event.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="candidate-mission" className="label">Misi (satu poin per baris)</label>
            <textarea
              id="candidate-mission"
              rows={4}
              className="input resize-y"
              value={form.misi}
              onChange={(event) => setForm({ ...form, misi: event.target.value })}
              required
            />
          </div>

          <div>
            <span className="label">Foto (JPG/PNG/WEBP, maks. 2 MB)</span>
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-4 sm:flex-row ${
                dragging
                  ? 'border-brand bg-brand/5 dark:border-cyanx'
                  : 'border-slate-200 dark:border-white/15'
              }`}
            >
              {preview ? (
                <img
                  src={preview}
                  alt="Pratinjau foto kandidat"
                  className="h-24 w-32 rounded-xl object-cover"
                />
              ) : (
                <span className="grid h-24 w-32 shrink-0 place-items-center rounded-xl bg-lightbg text-slate-400 dark:bg-navy-700/50">
                  <ImagePlus size={28} />
                </span>
              )}
              <div className="flex flex-1 flex-wrap items-center justify-center gap-2 sm:justify-start">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Pilih foto kandidat"
                  onChange={(event) => onPickFile(event.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="btn-ghost"
                >
                  <Upload size={16} /> Pilih atau jatuhkan foto
                </button>
                {preview && (
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                      setRemovePhoto(true);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <X size={16} /> Hapus foto
                  </button>
                )}
                <p className="w-full text-center text-xs text-slate-500 dark:text-slate-400 sm:text-left">
                  {file?.name ?? (preview && !removePhoto ? 'Foto saat ini' : 'Foto bersifat opsional')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row-reverse">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <Spinner size="sm" /> : null}
              {saving ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Simpan Kandidat'}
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

      <CandidateDetailModal candidate={detail} onClose={() => setDetail(null)} />

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus"
      >
        {deleteTarget && (
          <div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Yakin ingin menghapus kandidat{' '}
              <strong className="text-navy dark:text-white">
                {deleteTarget.nomor_urut}. {deleteTarget.nama}
              </strong>
              ?
            </p>
            {Number(deleteTarget.jumlah_suara ?? 0) > 0 && (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
                Kandidat sudah memiliki suara dan tidak dapat dihapus.
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-ghost"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void removeCandidate()}
                disabled={deleting || Number(deleteTarget.jumlah_suara ?? 0) > 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? <Spinner size="sm" /> : <Trash2 size={16} />}
                {deleting ? 'Menghapus…' : 'Hapus Kandidat'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
