import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, PieChart, UserCheck, Users, UserX } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import { api } from '../../lib/api';
import type { Dashboard } from '../../lib/types';

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  accent: string;
  hint?: string;
}) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-lift dark:bg-navy-800">
      <div className="flex items-start justify-between">
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${accent}`}>
          <Icon size={22} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-navy dark:text-white">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      {hint && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

function ProgressBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm font-semibold">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className="text-navy dark:text-white">{value}%</span>
      </div>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-navy/10 dark:bg-white/10"
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={`h-full rounded-full ${color} transition-[width] duration-700 ease-out`}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .get<Dashboard>('/admin/dashboard')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  if (error) return <div className="text-sm font-semibold text-red-600">{error}</div>;
  if (!data) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Memuat dashboard…" />
      </div>
    );
  }

  const opened = data.status_pemilihan === 'dibuka';

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy dark:text-white">Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Ringkasan progres pemilihan secara real-time.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              opened
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${opened ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            Pemilihan {opened ? 'Dibuka' : 'Ditutup'}
          </span>
        </div>
      </Reveal>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal delay={0.05}>
          <StatCard
            icon={Users}
            label="Total Pemilih"
            value={data.total_pemilih}
            accent="bg-brand/10 text-brand dark:bg-brand/20 dark:text-cyanx"
          />
        </Reveal>
        <Reveal delay={0.1}>
          <StatCard
            icon={UserCheck}
            label="Sudah Memilih"
            value={data.sudah_memilih}
            accent="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
          />
        </Reveal>
        <Reveal delay={0.15}>
          <StatCard
            icon={UserX}
            label="Belum Memilih"
            value={data.belum_memilih}
            accent="bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
          />
        </Reveal>
        <Reveal delay={0.2}>
          <StatCard
            icon={PieChart}
            label="Total Suara Masuk"
            value={data.total_suara}
            accent="bg-cyanx/15 text-sky-600 dark:bg-cyanx/15 dark:text-cyanx"
          />
        </Reveal>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Reveal delay={0.1} className="lg:col-span-2">
          <div className="h-full rounded-3xl bg-white p-6 shadow-soft dark:bg-navy-800">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-navy dark:text-white">Partisipasi Pemilih</h2>
              <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand dark:bg-cyanx/10 dark:text-cyanx">
                {data.persentase}%
              </span>
            </div>
            <div className="mt-5 space-y-5">
              <ProgressBar
                label="Sudah memilih"
                value={data.persentase}
                color="bg-gradient-to-r from-brand to-cyanx"
              />
              <ProgressBar
                label="Belum memilih"
                value={data.total_pemilih ? (data.belum_memilih / data.total_pemilih) * 100 : 0}
                color="bg-gradient-to-r from-amber-400 to-orange-400"
              />
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-lightbg p-4 text-center dark:bg-navy-700/50">
              <div>
                <p className="text-xl font-extrabold text-navy dark:text-white">{data.total_pemilih}</p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Terdaftar</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {data.sudah_memilih}
                </p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Selesai</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                  {data.belum_memilih}
                </p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sisa</p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="h-full rounded-3xl bg-gradient-to-br from-navy-900 to-navy-700 p-6 text-white shadow-lift">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-cyanx">
              {opened ? <CheckCircle2 size={22} /> : <Clock size={22} />}
            </span>
            <h2 className="mt-4 text-lg font-bold">Status Pemilihan</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              {opened
                ? 'Pemilihan sedang BERLANGSUNG. Pemilih dapat login dan memberikan suara. Quick count terkunci sampai ditutup.'
                : 'Pemilihan sedang DITUTUP. Kelola kandidat & pemilih, lalu buka pemilihan dari menu Pengaturan.'}
            </p>
            <div className="mt-5 rounded-2xl bg-white/10 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                Persentase partisipasi
              </p>
              <p className="mt-1 text-3xl font-extrabold text-cyanx">{data.persentase}%</p>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
