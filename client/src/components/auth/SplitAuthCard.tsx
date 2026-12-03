import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Nfc,
  UserRound,
  Vote,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../ui/Spinner';

type AuthMode = 'voter' | 'admin';
type VoterTab = 'token' | 'rfid';

interface Props {
  mode: AuthMode;
}

const slides = [
  {
    quote: 'Setiap pilihan ikut menentukan masa depan.',
  },
  {
    quote: 'Pilih dengan jujur, suaramu berarti.',
  },
  {
    quote: 'Bersama wujudkan pemilihan yang transparan.',
  },
];

function ElectionArtwork() {
  return (
    <svg
      viewBox="0 0 760 560"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label="Ilustrasi kotak suara di bawah langit malam"
    >
      <defs>
        <linearGradient id="election-sky" x1="0" x2="0.85" y1="0" y2="1">
          <stop offset="0" stopColor="#0b1022" />
          <stop offset=".54" stopColor="#182c51" />
          <stop offset=".83" stopColor="#794b61" />
          <stop offset="1" stopColor="#e79167" />
        </linearGradient>
        <radialGradient id="election-horizon" cx=".62" cy=".82" r=".55">
          <stop offset="0" stopColor="#ffb26f" stopOpacity=".65" />
          <stop offset="1" stopColor="#f08c62" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="election-box" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#4a8df5" />
          <stop offset="1" stopColor="#2347a6" />
        </linearGradient>
        <linearGradient id="election-paper" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d7e5ff" />
        </linearGradient>
      </defs>
      <rect width="760" height="560" fill="url(#election-sky)" />
      <rect width="760" height="560" fill="url(#election-horizon)" />
      <g fill="#e2ecff" opacity=".8">
        <circle cx="112" cy="93" r="2" />
        <circle cx="191" cy="141" r="1.5" />
        <circle cx="282" cy="80" r="2" />
        <circle cx="392" cy="125" r="1.5" />
        <circle cx="507" cy="81" r="2" />
        <circle cx="648" cy="122" r="1.5" />
        <circle cx="590" cy="190" r="1.2" />
        <circle cx="81" cy="214" r="1.4" />
      </g>
      <circle cx="558" cy="204" r="38" fill="#f3d9bd" opacity=".88" />
      <circle cx="572" cy="191" r="38" fill="#182c51" />
      <path d="M0 356 139 220l111 110 109-145 145 185 103-106 153 126v170H0z" fill="#101c37" opacity=".9" />
      <path d="m0 399 155-111 109 118 105-85 116 108 116-123 159 130v124H0z" fill="#152749" />
      <path d="m0 453 128-58 94 52 134-90 133 74 119-64 152 77v116H0z" fill="#1b3154" />
      <path d="M0 454c114-27 188-4 284 16 132 28 268-24 476-7v97H0z" fill="#111a2d" />
      <path d="M0 475c125-24 226 2 347 19 135 20 267-27 413-9v75H0z" fill="#131c2d" opacity=".88" />
      <g transform="translate(305 245)">
        <path d="m40 136 119-52 119 52v115H40z" fill="url(#election-box)" />
        <path d="m40 136 119 55v60L40 198z" fill="#315ab7" />
        <path d="m278 136-119 55v60l119-53z" fill="#244899" />
        <path d="m40 136 119-52 119 52-119 55z" fill="#6ba2fa" />
        <path d="m114 126 45 20 46-20" fill="none" stroke="#101c37" strokeWidth="10" strokeLinecap="round" />
        <g transform="rotate(-10 163 50)">
          <rect x="122" y="-13" width="86" height="114" rx="9" fill="url(#election-paper)" />
          <path d="M140 14h49M140 31h32" stroke="#9baac0" strokeWidth="5" strokeLinecap="round" />
          <rect x="140" y="49" width="22" height="22" rx="5" fill="#dbeafe" stroke="#5b8ee8" strokeWidth="2" />
          <path d="m145 60 5 5 10-12" fill="none" stroke="#2f5bea" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
      <path d="m180 260 7-7m0 7-7-7M612 297l8-8m0 8-8-8" stroke="#ffc28e" strokeWidth="2" strokeLinecap="round" opacity=".72" />
    </svg>
  );
}

export default function SplitAuthCard({ mode }: Props) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { admin, ready, voter, loginAdmin, loginVoter } = useAuth();
  const rfidRef = useRef<HTMLInputElement>(null);
  const helpTriggerRef = useRef<HTMLButtonElement>(null);
  const helpCloseRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<VoterTab>('token');
  const [token, setToken] = useState('');
  const [uid, setUid] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (ready && mode === 'voter' && voter) navigate('/bilik', { replace: true });
    if (ready && mode === 'admin' && admin) navigate('/admin', { replace: true });
  }, [admin, mode, navigate, ready, voter]);

  useEffect(() => {
    if (mode === 'voter' && tab === 'rfid') rfidRef.current?.focus();
  }, [mode, tab]);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  useEffect(() => {
    if (helpOpen) helpCloseRef.current?.focus();
  }, [helpOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') navigate('/');
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  async function submitVoter(value: string) {
    if (loading) return;
    const cleaned = value.trim().toUpperCase();
    if (!cleaned) {
      setError(tab === 'token' ? 'Kode token wajib diisi.' : 'UID RFID wajib diisi.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await loginVoter(tab, cleaned);
      navigate('/bilik', { replace: true });
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Login gagal. Coba lagi.';
      if (message.includes('Token tidak terdaftar')) setError('Token tidak terdaftar');
      else if (message.includes('Kartu RFID tidak terdaftar')) setError('Kartu RFID tidak terdaftar');
      else if (message.includes('sudah menggunakan hak pilih')) {
        setError('Anda sudah menggunakan hak pilih.');
      } else setError(message);
    } finally {
      setLoading(false);
      if (tab === 'rfid') {
        setUid('');
        rfidRef.current?.focus();
      }
    }
  }

  async function submitAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      await loginAdmin(username.trim(), password);
      navigate('/admin', { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Login gagal.');
    } finally {
      setLoading(false);
    }
  }

  function closeHelp() {
    setHelpOpen(false);
    helpTriggerRef.current?.focus();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#EEF0F3] px-4 pb-8 pt-20 sm:px-8 sm:pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-[53%] min-[900px]:block"
        style={{
          background: 'linear-gradient(135deg, #0b1022 0%, #142849 54%, #394260 100%)',
          clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)',
        }}
      />

      <Link
        to="/"
        className="fixed left-4 top-4 z-30 inline-flex items-center gap-2 rounded-xl border border-slate-300/70 bg-white/70 px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur transition hover:border-blue-300 hover:bg-white hover:text-[#2F5BEA] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:left-8 sm:top-7"
      >
        <ArrowLeft size={17} /> Kembali ke Beranda
      </Link>

      <motion.section
        initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 grid w-full max-w-[1000px] grid-cols-1 overflow-hidden rounded-[28px] bg-white shadow-[0_28px_90px_-32px_rgba(27,39,68,0.32)] min-[900px]:h-[560px] min-[900px]:grid-cols-[48%_52%]"
      >
        <section
          aria-label="Informasi pemilihan"
          className="relative isolate h-40 overflow-hidden rounded-t-[28px] bg-[#101a34] text-white min-[900px]:h-full min-[900px]:rounded-l-[28px] min-[900px]:rounded-tr-none"
        >
          <div
            className="absolute inset-0 min-[900px]:[clip-path:polygon(0_0,100%_0,89%_100%,0_100%)]"
            style={{ background: 'linear-gradient(150deg, #111629 0%, #18335b 52%, #e28b68 100%)' }}
          >
            <ElectionArtwork />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101729]/80 via-transparent to-[#101729]/25" />
          </div>

          <div className="absolute left-5 right-4 top-4 z-10 flex items-center justify-between gap-2 sm:left-7 sm:right-6 sm:top-6">
            <p className="text-[11px] font-semibold tracking-wide text-white/90 sm:text-sm">
              Pemilihan Ketua Organisasi
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/"
                className="rounded-full border border-white/45 bg-white/[0.06] px-3 py-1.5 text-[10px] font-medium text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-4 sm:text-xs"
              >
                Beranda
              </Link>
              <button
                type="button"
                ref={helpTriggerRef}
                onClick={() => setHelpOpen(true)}
                className="rounded-full border border-white/45 bg-white/[0.06] px-3 py-1.5 text-[10px] font-medium text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-4 sm:text-xs"
              >
                Bantuan
              </button>
            </div>
          </div>

          <div className="absolute bottom-4 left-5 right-5 z-10 flex items-end justify-between gap-3 sm:bottom-7 sm:left-7 sm:right-[13%]">
            <div className="min-w-0 flex-1">
              <motion.p
                key={activeSlide}
                initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.25 }}
                className="mb-2 line-clamp-1 text-[10px] font-medium text-white/85 sm:text-xs"
                aria-live="polite"
              >
                “{slides[activeSlide].quote}”
              </motion.p>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-950/35 p-2 backdrop-blur-md sm:gap-3 sm:px-3 sm:py-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/30 bg-gradient-to-br from-cyan-300 to-blue-500 text-white shadow-md sm:h-10 sm:w-10">
                  <UserRound size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-semibold text-white sm:text-xs">
                    Satu Siswa, Satu Suara
                  </span>
                  <span className="mt-0.5 block text-[9px] text-white/65 sm:text-[10px]">E-Voting Sekolah</span>
                </span>
              </div>
            </div>
            <div className="mb-0.5 flex shrink-0 gap-1.5">
              <button
                type="button"
                aria-label="Slide sebelumnya"
                onClick={() => setActiveSlide((current) => (current + slides.length - 1) % slides.length)}
                className="grid h-8 w-8 place-items-center rounded-full border border-white/35 bg-slate-950/25 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-9 sm:w-9"
              >
                <ArrowLeft size={14} />
              </button>
              <button
                type="button"
                aria-label="Slide berikutnya"
                onClick={() => setActiveSlide((current) => (current + 1) % slides.length)}
                className="grid h-8 w-8 place-items-center rounded-full border border-white/35 bg-slate-950/25 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-9 sm:w-9"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </section>

        <section className="flex min-w-0 items-center justify-center px-6 py-7 sm:px-10 sm:py-9 min-[900px]:px-12 min-[900px]:py-10">
          <div className="w-full max-w-[390px]">
            <div className="mb-9 flex items-center justify-between">
              <Link
                to="/"
                className="text-[17px] font-extrabold tracking-[0.12em] text-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
              >
                SUARAKITA
              </Link>
              <label className="relative">
                <span className="sr-only">Bahasa</span>
                <select
                  aria-label="Bahasa"
                  defaultValue="ID"
                  className="appearance-none rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-slate-600 outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
                >
                  <option value="ID">ID</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              </label>
            </div>

            <header className="mb-6">
              <h1 className="text-[30px] font-bold leading-tight tracking-tight text-slate-900">
                Halo, {mode === 'voter' ? 'Pemilih' : 'Admin'}
              </h1>
              <p className="mt-2 text-sm text-slate-500">Selamat datang di SuaraKita</p>
            </header>

            {mode === 'voter' ? (
              <VoterForm
                tab={tab}
                setTab={(nextTab) => {
                  setTab(nextTab);
                  setError(null);
                }}
                token={token}
                setToken={setToken}
                uid={uid}
                setUid={setUid}
                rfidRef={rfidRef}
                error={error}
                loading={loading}
                onSubmit={submitVoter}
              />
            ) : (
              <>
                {error && <ErrorBanner message={error} />}
                <form onSubmit={submitAdmin} className="space-y-4">
                  <div>
                    <label htmlFor="admin-username" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Username
                    </label>
                    <div className="relative">
                      <UserRound size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="admin-username"
                        autoFocus
                        required
                        autoComplete="username"
                        placeholder="Masukkan username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        disabled={loading}
                        className="auth-input pl-10 pr-3"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <div className="relative">
                      <LockKeyhole size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        placeholder="Masukkan password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={loading}
                        className="auth-input pl-10 pr-11"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        aria-pressed={showPassword}
                        disabled={loading}
                        onClick={() => setShowPassword((visible) => !visible)}
                        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50"
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" disabled={loading} className="auth-submit">
                    {loading ? <Spinner size="sm" /> : <LockKeyhole size={16} />}
                    {loading ? 'Memverifikasi…' : 'Masuk'}
                  </button>
                </form>
                <Link
                  to="/masuk"
                  className="mt-5 block text-center text-xs font-medium text-[#2F5BEA] transition hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  Kembali ke login pemilih
                </Link>
              </>
            )}
          </div>
        </section>
      </motion.section>

      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeHelp();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 id="help-title" className="text-lg font-bold text-slate-900">Butuh bantuan?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {mode === 'voter'
                ? 'Masuk menggunakan token atau kartu RFID yang diberikan panitia. Jika data tidak dikenali, hubungi panitia pemilihan di sekolah.'
                : 'Gunakan username dan password admin yang diberikan saat pemasangan. Jika tidak bisa masuk, hubungi pengelola sistem.'}
            </p>
            <button ref={helpCloseRef} type="button" onClick={closeHelp} className="auth-submit mt-5">
              Mengerti
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

interface VoterFormProps {
  tab: VoterTab;
  setTab: (tab: VoterTab) => void;
  token: string;
  setToken: (token: string) => void;
  uid: string;
  setUid: (uid: string) => void;
  rfidRef: React.RefObject<HTMLInputElement>;
  error: string | null;
  loading: boolean;
  onSubmit: (value: string) => void;
}

function VoterForm({
  tab,
  setTab,
  token,
  setToken,
  uid,
  setUid,
  rfidRef,
  error,
  loading,
  onSubmit,
}: VoterFormProps) {
  return (
    <>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Metode login pemilih">
        {([
          { id: 'token', label: 'Token' },
          { id: 'rfid', label: 'Kartu RFID' },
        ] as const).map(({ id, label }) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="voter-login-panel"
            disabled={loading}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50 ${
              tab === id ? 'bg-white text-[#2F5BEA] shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        id="voter-login-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(tab === 'token' ? token : uid);
        }}
        className="space-y-4"
      >
        {tab === 'token' ? (
          <div>
            <label htmlFor="voter-token" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Token Pemilih
            </label>
            <div className="relative">
              <KeyRound size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="voter-token"
                autoFocus
                required
                maxLength={16}
                autoComplete="off"
                placeholder="Masukkan kode token"
                value={token}
                onChange={(event) => setToken(event.target.value.toUpperCase())}
                disabled={loading}
                className="auth-input pl-10 pr-3"
              />
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="voter-uid" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kartu RFID
            </label>
            <div className="relative">
              <Nfc size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="voter-uid"
                ref={rfidRef}
                required
                maxLength={64}
                autoComplete="off"
                inputMode="text"
                placeholder="Tempelkan kartu pada reader"
                value={uid}
                onChange={(event) => setUid(event.target.value)}
                disabled={loading}
                className="auth-input pl-10 pr-3"
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Tempelkan kartu pada reader; saat Enter terkirim, login otomatis. Ketik UID manual jika reader tidak ada.
            </p>
          </div>
        )}

        {error && <ErrorBanner message={error} />}
        <button type="submit" disabled={loading} className="auth-submit">
          {loading ? <Spinner size="sm" /> : <Vote size={17} />}
          {loading ? 'Memverifikasi…' : 'Masuk'}
        </button>
      </form>

      <Link
        to="/admin/login"
        className="mt-5 block text-center text-xs font-medium text-[#2F5BEA] transition hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
      >
        Anda admin? Login Admin
      </Link>
    </>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
    >
      <AlertCircle size={15} className="shrink-0" />
      <span>{message}</span>
    </div>
  );
}
