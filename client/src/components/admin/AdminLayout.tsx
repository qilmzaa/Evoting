import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Nfc,
  Settings,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import Logo from '../ui/Logo';
import ThemeToggle from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useAdminRfid } from '../../context/AdminRfidContext';

const menus = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/kandidat', label: 'Kandidat', icon: UserRound },
  { to: '/admin/pemilih', label: 'Pemilih', icon: Users },
  { to: '/admin/rfid', label: 'Pendaftaran RFID', icon: Nfc },
  { to: '/admin/cetak-token', label: 'Cetak Token', icon: FileText },
  { to: '/admin/pengaturan', label: 'Pengaturan', icon: Settings },
  { to: '/admin/quick-count', label: 'Quick Count', icon: BarChart3 },
];

/** Layout panel admin: sidebar (drawer di mobile) + konten. */
export default function AdminLayout() {
  return <AdminLayoutContent />;
}

function AdminLayoutContent() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { quickScanEnabled, setQuickScanEnabled, scannerActive, scanPulse } = useAdminRfid();

  const scanToggle = (mobile = false) => (
    <button
      type="button"
      aria-label="Scan Kartu Otomatis"
      aria-pressed={quickScanEnabled}
      title={scannerActive && !quickScanEnabled ? 'Pemindai RFID aktif untuk mode halaman saat ini' : undefined}
      onClick={() => setQuickScanEnabled(!quickScanEnabled)}
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        scannerActive
          ? 'border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300'
          : 'border-navy/10 bg-white text-slate-600 hover:bg-navy/5 dark:border-white/10 dark:bg-navy-800 dark:text-slate-300'
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          scannerActive ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
        } ${scanPulse ? 'ring-4 ring-emerald-300/50' : ''}`}
        aria-hidden="true"
      />
      <Nfc size={mobile ? 16 : 15} aria-hidden="true" />
      <span>{mobile ? 'RFID' : 'Scan Kartu Otomatis'}</span>
      <span className="rounded-md bg-black/5 px-1.5 py-0.5 dark:bg-white/10">
        {quickScanEnabled ? 'Aktif' : scannerActive ? 'Mode halaman' : 'Nonaktif'}
      </span>
    </button>
  );

  const navItems = (
    <nav className="flex flex-col gap-1.5">
      {menus.map((m) => (
        <NavLink
          key={m.to}
          to={m.to}
          end={'end' in m ? m.end : false}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
              isActive
                ? 'bg-brand text-white shadow-[0_10px_24px_-12px_rgba(47,91,234,0.9)]'
                : 'text-slate-600 hover:bg-brand/10 hover:text-brand dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-cyanx'
            }`
          }
        >
          <m.icon size={18} />
          {m.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-lightbg dark:bg-navy-900">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-navy-800 lg:flex">
        <Logo />
        <div className="mt-8 flex-1">{navItems}</div>
        <div className="rounded-2xl bg-lightbg p-4 dark:bg-navy-700/50">
          <p className="truncate text-sm font-bold text-navy dark:text-white">{admin?.username}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Administrator</p>
          <button
            onClick={() => logout().then(() => navigate('/admin/login', { replace: true }))}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-700 dark:bg-brand dark:hover:bg-brand-600"
          >
            <LogOut size={14} /> Keluar
          </button>
        </div>
      </aside>

      {/* Header mobile */}
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-navy/10 bg-white/90 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-navy-900/90 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Buka menu admin"
          className="grid h-10 w-10 place-items-center rounded-xl bg-navy/5 text-navy dark:bg-white/10 dark:text-white"
        >
          <Menu size={20} />
        </button>
        <Logo className="h-8" />
        <div className="flex items-center gap-2">
          {scanToggle(true)}
          <ThemeToggle />
        </div>
      </div>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-900/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white p-5 shadow-lift dark:bg-navy-800">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                onClick={() => setOpen(false)}
                aria-label="Tutup menu"
                className="grid h-10 w-10 place-items-center rounded-xl bg-navy/5 dark:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mt-8 flex-1">{navItems}</div>
            <button
              onClick={() => logout().then(() => navigate('/admin/login', { replace: true }))}
              className="flex items-center justify-center gap-2 rounded-2xl bg-navy px-4 py-3 text-sm font-bold text-white dark:bg-brand"
            >
              <LogOut size={16} /> Keluar
            </button>
          </div>
        </div>
      )}

      {/* Konten */}
      <div className="lg:pl-64">
        <div className="hidden h-16 items-center justify-between border-b border-navy/10 bg-white/80 px-8 backdrop-blur dark:border-white/10 dark:bg-navy-900/80 lg:flex">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            Panel Administrator — SuaraKita
          </p>
          <div className="flex items-center gap-3">
            {scanToggle()}
            <ThemeToggle />
          </div>
        </div>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
