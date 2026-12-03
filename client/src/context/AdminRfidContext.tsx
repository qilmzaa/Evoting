import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import Alert from '../components/ui/Alert';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import useRfidScanner from '../hooks/useRfidScanner';
import { api } from '../lib/api';

type ScanHandler = (uid: string) => void | Promise<void>;

interface LookupVoter {
  id: number;
  nama: string;
  kelas: string;
  status_memilih: 0 | 1;
}

interface RfidContextValue {
  quickScanEnabled: boolean;
  setQuickScanEnabled: (enabled: boolean) => void;
  scannerActive: boolean;
  scanPulse: boolean;
  registerScanHandler: (handler: ScanHandler) => () => void;
}

interface Toast {
  kind: 'success' | 'error' | 'info';
  message: string;
  voter?: LookupVoter;
}

const RfidContext = createContext<RfidContextValue | null>(null);

function playScanBeep() {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;
  try {
    const context = new AudioContextConstructor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.value = 0.06;
    oscillator.connect(gain);
    gain.connect(context.destination);
    void context
      .resume()
      .then(() => {
        const startAt = context.currentTime;
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.07);
        window.setTimeout(() => void context.close(), 120);
      })
      .catch((error: unknown) => {
        console.warn('Tidak dapat memutar bunyi scan RFID.', error);
        void context.close();
      });
  } catch (error) {
    console.warn('Tidak dapat memutar bunyi scan RFID.', error);
  }
}

export function AdminRfidProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [quickScanEnabled, setQuickScanEnabled] = useState(false);
  const [hasCustomHandler, setHasCustomHandler] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [quickAdd, setQuickAdd] = useState<{ uid: string } | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickClass, setQuickClass] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const customHandlerRef = useRef<{ key: symbol; handler: ScanHandler } | null>(null);
  const quickAddRef = useRef(false);
  const inAdminPanel =
    pathname === '/admin' || (pathname.startsWith('/admin/') && pathname !== '/admin/login');
  const scannerActive = inAdminPanel && (quickScanEnabled || hasCustomHandler);

  const registerScanHandler = useCallback((handler: ScanHandler) => {
    const key = Symbol('rfid-handler');
    customHandlerRef.current = { key, handler };
    setHasCustomHandler(true);
    return () => {
      if (customHandlerRef.current?.key !== key) return;
      customHandlerRef.current = null;
      setHasCustomHandler(false);
    };
  }, []);

  const showToast = useCallback((nextToast: Toast) => {
    setToast(nextToast);
  }, []);

  const closeQuickAdd = useCallback(() => {
    quickAddRef.current = false;
    setQuickAdd(null);
    setQuickError(null);
  }, []);

  useEffect(() => {
    if (inAdminPanel) return;
    setQuickScanEnabled(false);
    customHandlerRef.current = null;
    setHasCustomHandler(false);
    closeQuickAdd();
    setToast(null);
  }, [closeQuickAdd, inAdminPanel]);

  const handleScan = useCallback(
    async (uid: string) => {
      setScanPulse(true);
      window.setTimeout(() => setScanPulse(false), 500);
      playScanBeep();

      const customHandler = customHandlerRef.current?.handler;
      if (customHandler) {
        try {
          await customHandler(uid);
        } catch (error) {
          showToast({
            kind: 'error',
            message: error instanceof Error ? error.message : 'Gagal memproses scan RFID.',
          });
        }
        return;
      }

      if (!inAdminPanel || !quickScanEnabled) return;
      if (quickAddRef.current) {
        showToast({ kind: 'info', message: 'Selesaikan pendaftaran pemilih sebelum scan kartu berikutnya.' });
        return;
      }

      try {
        const result = await api.get<{ found: boolean; voter?: LookupVoter }>(
          `/admin/rfid/lookup?uid=${encodeURIComponent(uid)}`,
        );
        if (result.found && result.voter) {
          showToast({
            kind: 'info',
            voter: result.voter,
            message: `Kartu sudah terdaftar: ${result.voter.nama} (${result.voter.kelas}) — status: ${
              result.voter.status_memilih ? 'Sudah Memilih' : 'Belum Memilih'
            }`,
          });
          return;
        }

        quickAddRef.current = true;
        setQuickName('');
        setQuickClass('');
        setQuickError(null);
        setQuickAdd({ uid });
      } catch (error) {
        showToast({
          kind: 'error',
          message: error instanceof Error ? error.message : 'Gagal mencari UID RFID.',
        });
      }
    },
    [inAdminPanel, quickScanEnabled, showToast],
  );

  useRfidScanner(scannerActive, handleScan);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.voter ? 8000 : 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const value = useMemo(
    () => ({
      quickScanEnabled,
      setQuickScanEnabled,
      scannerActive,
      scanPulse,
      registerScanHandler,
    }),
    [quickScanEnabled, scannerActive, scanPulse, registerScanHandler],
  );

  async function saveQuickVoter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quickAdd || quickSaving) return;
    setQuickSaving(true);
    setQuickError(null);
    try {
      await api.post('/admin/voters', {
        nama: quickName.trim(),
        kelas: quickClass.trim(),
        rfid_uid: quickAdd.uid,
      });
      closeQuickAdd();
      showToast({ kind: 'success', message: `Pemilih ${quickName.trim()} berhasil didaftarkan.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menambahkan pemilih.';
      setQuickError(message);
      showToast({ kind: 'error', message });
    } finally {
      setQuickSaving(false);
    }
  }

  return (
    <RfidContext.Provider value={value}>
      {children}

      {toast && (
        <div
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`fixed right-4 top-20 z-[60] flex max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lift ${
            toast.kind === 'success'
              ? 'bg-emerald-600'
              : toast.kind === 'error'
                ? 'bg-red-600'
                : 'bg-navy-800'
          }`}
        >
          {toast.kind === 'success' ? <CheckCircle2 size={18} /> : null}
          <span className="flex-1">{toast.message}</span>
          {toast.voter && (
            <button
              type="button"
              onClick={() => {
                navigate(`/admin/pemilih?q=${encodeURIComponent(toast.voter!.nama)}`);
                setToast(null);
              }}
              className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold hover:bg-white/25"
            >
              Lihat/Ubah
            </button>
          )}
          <button type="button" onClick={() => setToast(null)} aria-label="Tutup notifikasi">
            <X size={16} />
          </button>
        </div>
      )}

      <Modal
        open={!!quickAdd}
        onClose={() => !quickSaving && closeQuickAdd()}
        title="Pemilih Baru Terdeteksi"
      >
        {quickAdd && (
          <form onSubmit={saveQuickVoter} className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              UID belum terdaftar. Isi nama dan kelas untuk membuat pemilih baru.
            </p>
            {quickError && <Alert variant="error">{quickError}</Alert>}
            <div>
              <label htmlFor="quick-rfid-uid" className="label">UID Kartu</label>
              <input
                id="quick-rfid-uid"
                className="input font-mono uppercase"
                value={quickAdd.uid}
                readOnly
                aria-readonly="true"
              />
            </div>
            <div>
              <label htmlFor="quick-voter-name" className="label">Nama Lengkap</label>
              <input
                id="quick-voter-name"
                className="input"
                value={quickName}
                onChange={(event) => setQuickName(event.target.value)}
                autoFocus
                data-modal-autofocus
                required
              />
            </div>
            <div>
              <label htmlFor="quick-voter-class" className="label">Kelas</label>
              <input
                id="quick-voter-class"
                className="input"
                value={quickClass}
                onChange={(event) => setQuickClass(event.target.value)}
                placeholder="XI IPA 1"
                required
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeQuickAdd}
                disabled={quickSaving}
                className="btn-ghost"
              >
                Batal
              </button>
              <button type="submit" disabled={quickSaving} className="btn-primary">
                {quickSaving ? <Spinner size="sm" /> : null}
                {quickSaving ? 'Menyimpan…' : 'Simpan Pemilih'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </RfidContext.Provider>
  );
}

export function useAdminRfid() {
  const context = useContext(RfidContext);
  if (!context) throw new Error('useAdminRfid harus digunakan di dalam AdminRfidProvider.');
  return context;
}
