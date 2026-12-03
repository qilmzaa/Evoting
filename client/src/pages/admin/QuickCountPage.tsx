import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Crown, Lock, RefreshCw, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import CandidateAvatar from '../../components/candidate/CandidateAvatar';
import { api } from '../../lib/api';
import type { QuickCountResult, StatusPemilihan } from '../../lib/types';

const COLORS = ['#2F5BEA', '#38BDF8', '#6366F1', '#10B981', '#F59E0B', '#EF4444'];

function fmt(n: number) {
  return n.toLocaleString('id-ID');
}

/** Quick count — hanya setelah pemilihan ditutup (dijaga backend). */
export default function QuickCountPage() {
  const [data, setData] = useState<QuickCountResult | null>(null);
  const [locked, setLocked] = useState(false);
  const [lockedMsg, setLockedMsg] = useState('');
  const [status, setStatus] = useState<StatusPemilihan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get<QuickCountResult>('/admin/quickcount')
      .then((r) => {
        setData(r);
        setLocked(false);
      })
      .catch((e) => {
        if (e.status === 403) {
          setLocked(true);
          setLockedMsg(e.message);
        } else {
          setError(e.message);
        }
      })
      .finally(() => setLoading(false));
    api
      .get<{ status_pemilihan: StatusPemilihan }>('/admin/settings')
      .then((s) => setStatus(s.status_pemilihan))
      .catch(() => {});
  }, []);

  useEffect(load, [load]);

  const chartData =
    data?.kandidat.map((k) => ({
      name: k.nama.length > 12 ? `${k.nama.slice(0, 12)}…` : k.nama,
      nomor: k.nomor_urut,
      suara: k.jumlah_suara,
      persentase: k.persentase,
    })) ?? [];

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy dark:text-white">Quick Count</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Rekapitulasi suara — hanya setelah pemilihan ditutup.
            </p>
          </div>
          <button onClick={load} className="btn-ghost">
            <RefreshCw size={15} /> Muat Ulang
          </button>
        </div>
      </Reveal>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner label="Memuat hasil…" />
        </div>
      ) : locked ? (
        /* ---------- TERKUNCI ---------- */
        <Reveal>
          <div className="mx-auto max-w-xl rounded-3xl bg-white p-10 text-center shadow-soft dark:bg-navy-800">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Lock size={30} />
            </span>
            <h2 className="mt-5 text-xl font-extrabold text-navy dark:text-white">
              Quick Count Terkunci
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {lockedMsg ||
                'Quick count hanya dapat diakses setelah pemilihan ditutup oleh panitia.'}
            </p>
            {status && (
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                Status saat ini: {status}
              </p>
            )}
            <div className="mt-6 rounded-2xl bg-lightbg p-4 text-left text-xs leading-relaxed text-slate-500 dark:bg-navy-700/50 dark:text-slate-400">
              Penguncian dilakukan di <strong>backend</strong>: endpoint mengembalikan 403 selama
              status pemilihan masih <em>dibuka</em>, sehingga hasil tidak dapat diintip lewat
              permintaan API apa pun.
            </div>
          </div>
        </Reveal>
      ) : data ? (
        <>
          {/* ---------- RINGKASAN ---------- */}
          <div className="grid gap-5 sm:grid-cols-3">
            <Reveal>
              <div className="rounded-3xl bg-white p-5 shadow-soft dark:bg-navy-800">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand dark:bg-cyanx/10 dark:text-cyanx">
                  <BarChart3 size={20} />
                </span>
                <p className="mt-3 text-3xl font-extrabold text-navy dark:text-white">
                  {fmt(data.total_suara)}
                </p>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Total Suara Masuk
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.05}>
              <div className="rounded-3xl bg-white p-5 shadow-soft dark:bg-navy-800">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <TrendingUp size={20} />
                </span>
                <p className="mt-3 text-3xl font-extrabold text-navy dark:text-white">
                  {data.kandidat.length}
                </p>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Kandidat Bersaing
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-navy-700 p-5 text-white shadow-lift">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-cyanx">
                  <Crown size={20} />
                </span>
                <p className="mt-3 text-lg font-extrabold leading-tight">
                  {data.pemenang && data.pemenang.length
                    ? data.seri
                      ? `SERI: ${data.pemenang.map((p) => p.nama).join(' & ')}`
                      : `${data.pemenang[0].nama}`
                    : 'Belum ada pemenang'}
                </p>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                  {data.pemenang && data.pemenang.length
                    ? data.seri
                      ? 'Perolehan suara sama tertinggi'
                      : 'Pemenang pemilihan'
                    : 'Suara belum masuk'}
                </p>
              </div>
            </Reveal>
          </div>

          {data.seri && data.pemenang && data.pemenang.length > 1 && (
            <Alert variant="info">
              Terjadi <strong>SERI</strong> antara{' '}
              {data.pemenang.map((p) => `${p.nama} (No. ${p.nomor_urut})`).join(' dan ')} —
              keputusan akhir sepenuhnya wewenang panitia.
            </Alert>
          )}
          {!data.total_suara && (
            <Alert variant="info">
              Belum ada suara tercatat, sehingga belum ada pemenang.
            </Alert>
          )}

          {/* ---------- GRAFIK ---------- */}
          <div className="grid gap-5 lg:grid-cols-5">
            <Reveal className="lg:col-span-3">
              <div className="h-full rounded-3xl bg-white p-5 shadow-soft dark:bg-navy-800">
                <h2 className="font-bold text-navy dark:text-white">Perolehan Suara</h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#94A3B8" allowDecimals={false} />
                      <Tooltip
                        cursor={{ fill: 'rgba(47,91,234,0.08)' }}
                        formatter={(value: number, _name, item) => [
                          `${fmt(value)} suara (${item?.payload?.persentase ?? 0}%)`,
                          'Suara',
                        ]}
                        contentStyle={{
                          borderRadius: 16,
                          border: 'none',
                          boxShadow: '0 10px 30px -10px rgba(11,27,63,0.3)',
                          fontSize: 13,
                        }}
                      />
                      <Bar dataKey="suara" radius={[10, 10, 0, 0]}>
                        {chartData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-2">
              <div className="h-full rounded-3xl bg-white p-5 shadow-soft dark:bg-navy-800">
                <h2 className="font-bold text-navy dark:text-white">Persentase Suara</h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="suara"
                        nameKey="name"
                        innerRadius="55%"
                        outerRadius="85%"
                        paddingAngle={3}
                      >
                        {chartData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, _name, item) => [
                          `${fmt(value)} suara (${item?.payload?.persentase ?? 0}%)`,
                          'Suara',
                        ]}
                        contentStyle={{
                          borderRadius: 16,
                          border: 'none',
                          boxShadow: '0 10px 30px -10px rgba(11,27,63,0.3)',
                          fontSize: 13,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-2">
                  {data.kandidat.map((k, i) => (
                    <div key={k.id} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ background: COLORS[i % COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-semibold text-slate-600 dark:text-slate-300">
                        {k.nama}
                      </span>
                      <span className="ml-auto font-bold text-navy dark:text-white">
                        {k.persentase}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          {/* ---------- DETAIL PER KANDIDAT ---------- */}
          <Reveal>
            <div className="overflow-hidden rounded-3xl bg-white shadow-soft dark:bg-navy-800">
              <div className="border-b border-navy/10 px-5 py-4 dark:border-white/10">
                <h2 className="font-bold text-navy dark:text-white">Rekapitulasi per Kandidat</h2>
              </div>
              <ul className="divide-y divide-navy/5 dark:divide-white/5">
                {data.kandidat.map((k) => (
                  <li key={k.id} className="flex items-center gap-4 px-5 py-4">
                    <CandidateAvatar candidate={k} className="h-12 w-12 text-sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-navy dark:text-white">
                        <span className="mr-2 text-slate-400">#{k.nomor_urut}</span>
                        {k.nama}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{k.kelas}</p>
                    </div>
                    <div className="w-28 text-right sm:w-40">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand to-cyanx"
                          style={{ width: `${k.persentase}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {k.persentase}%
                      </p>
                    </div>
                    <div className="w-20 text-right">
                      <p className="text-lg font-extrabold text-navy dark:text-white">
                        {fmt(k.jumlah_suara)}
                      </p>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">suara</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </>
      ) : null}
    </div>
  );
}
