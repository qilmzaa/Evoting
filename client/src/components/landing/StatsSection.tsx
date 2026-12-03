import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { UserCheck, Users, Percent } from 'lucide-react';
import Reveal from '../ui/Reveal';
import type { PublicStats } from '../../lib/types';

/** Counter animasi yang berhenti di angka target. */
function useCounter(target: number, active: boolean, duration = 1400) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (reduce) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration, reduce]);

  return value;
}

function StatCard({
  icon: Icon,
  label,
  value,
  suffix = '',
  active,
  accent,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  suffix?: string;
  active: boolean;
  accent: string;
}) {
  const n = useCounter(value, active);
  return (
    <div className="rounded-3xl bg-white p-6 text-center shadow-soft transition hover:-translate-y-1.5 hover:shadow-lift dark:bg-navy-800">
      <span className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl ${accent}`}>
        <Icon size={22} />
      </span>
      <p className="mt-4 text-4xl font-extrabold tracking-tight text-navy dark:text-white">
        {n.toLocaleString('id-ID')}
        {suffix}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

/** Statistik partisipasi (persentase saja, tanpa perolehan kandidat). */
export default function StatsSection({ stats }: { stats: PublicStats | null }) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="bg-white py-20 dark:bg-navy-800/40 lg:py-24" id="statistik">
      <div className="container-x">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand dark:text-cyanx">
            Statistik Partisipasi
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl dark:text-white">
            Berapa banyak yang sudah menyuarakan pilihannya?
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300">
            Angka partisipasi diperbarui dari sistem — tanpa menampilkan perolehan per kandidat.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          <StatCard
            icon={Users}
            label="Total Pemilih"
            value={stats?.total_pemilih ?? 0}
            active={active}
            accent="bg-brand/10 text-brand dark:bg-brand/20 dark:text-cyanx"
          />
          <StatCard
            icon={UserCheck}
            label="Sudah Memilih"
            value={stats?.sudah_memilih ?? 0}
            active={active}
            accent="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
          />
          <StatCard
            icon={Percent}
            label="Partisipasi"
            value={Math.round(stats?.persentase ?? 0)}
            suffix="%"
            active={active}
            accent="bg-cyanx/15 text-sky-600 dark:bg-cyanx/15 dark:text-cyanx"
          />
        </div>

        {/* Progress bar partisipasi */}
        <Reveal className="mx-auto mt-10 max-w-3xl">
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand to-cyanx transition-[width] duration-1000 ease-out"
              style={{ width: `${Math.min(stats?.persentase ?? 0, 100)}%` }}
              role="progressbar"
              aria-valuenow={Math.round(stats?.persentase ?? 0)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Persentase partisipasi"
            />
          </div>
          <p className="mt-3 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
            {stats?.persentase ?? 0}% pemilih telah menggunakan hak pilihnya
          </p>
        </Reveal>
      </div>
    </section>
  );
}
