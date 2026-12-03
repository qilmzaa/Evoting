import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { ArrowRight, CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PublicStats, StatusPemilihan } from '../../lib/types';

const heroImage = new URL('../../assets/hero/hero.svg', import.meta.url).href;

interface Props {
  status: StatusPemilihan | null;
  stats: PublicStats | null;
}

function AnimatedCounter({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  const [count, setCount] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      setCount(value);
      return;
    }

    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(Math.max((now - startedAt) / 1000, 0), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, value]);

  return <>{count.toLocaleString('id-ID')}</>;
}

export default function Hero({ status, stats }: Props) {
  const reduce = useReducedMotion();
  const opened = status === 'dibuka';
  const heroRef = useRef<HTMLElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 90, damping: 22 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 90, damping: 22 });
  const scrollPosition = useMotionValue(0);
  const smoothScrollPosition = useSpring(scrollPosition, { stiffness: 65, damping: 24 });

  const totalVotes = stats?.sudah_memilih ?? 1284;
  const participation = Math.min(100, Math.max(0, stats?.persentase ?? 82));

  useEffect(() => {
    if (reduce) return;
    const updateScrollOffset = () => {
      const section = heroRef.current;
      if (!section) return;
      const progress = Math.min(
        1,
        Math.max(0, -section.getBoundingClientRect().top / section.offsetHeight),
      );
      scrollPosition.set(progress * 20);
    };
    updateScrollOffset();
    window.addEventListener('scroll', updateScrollOffset, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollOffset);
  }, [reduce, scrollPosition]);

  function moveWithPointer(event: PointerEvent<HTMLElement>) {
    if (reduce) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 14);
    pointerY.set(((event.clientY - bounds.top) / bounds.height - 0.5) * 14);
  }

  function resetPointer() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <section
      ref={heroRef}
      id="beranda"
      onPointerMove={moveWithPointer}
      onPointerLeave={resetPointer}
      className="relative flex min-h-screen items-center overflow-hidden bg-navy-900 pt-20"
    >
      <div
        className="absolute -left-28 top-[18%] h-80 w-80 rounded-full bg-brand/25 blur-[100px]"
        aria-hidden="true"
      />
      <div
        className="absolute -right-20 bottom-[12%] h-80 w-80 rounded-full bg-cyanx/20 blur-[100px]"
        aria-hidden="true"
      />
      <div
        className="absolute left-[45%] top-[10%] h-48 w-48 rounded-full bg-indigo-500/10 blur-[80px]"
        aria-hidden="true"
      />

      <div className="container-x relative z-10 grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-12 lg:py-20">
        <motion.div
          className="max-w-3xl"
          initial={reduce ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.7, ease: 'easeOut' }}
        >
          <motion.span
            initial={reduce ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: reduce ? 0 : 0.15, duration: 0.4 }}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wider backdrop-blur ${
              opened
                ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                : 'border-white/30 bg-white/10 text-white/90'
            }`}
          >
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`absolute inline-flex h-full w-full rounded-full ${
                  opened ? 'bg-emerald-400' : 'bg-slate-400'
                } ${reduce ? '' : 'animate-ping'} opacity-70`}
              />
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  opened ? 'bg-emerald-400' : 'bg-slate-400'
                }`}
              />
            </span>
            {status === null ? 'Memuat status…' : opened ? 'Pemilihan Dibuka' : 'Pemilihan Ditutup'}
          </motion.span>

          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Pilih Pemimpin Masa Depan,{' '}
            <span className="bg-gradient-to-r from-cyanx to-brand-400 bg-clip-text text-transparent">
              Secara Digital.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
            SuaraKita — platform e-voting pemilihan ketua organisasi sekolah yang aman, cepat, dan
            transparan. Satu pemilih, satu suara, hasil terjamin integritasnya.
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link to="/masuk" className="btn-primary px-7 py-4 text-base">
              Mulai Memilih <ArrowRight size={18} />
            </Link>
            <Link to="/admin/login" className="btn-outline px-7 py-4 text-base">
              <Lock size={17} /> Login Admin
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6 text-xs font-semibold uppercase tracking-wider text-white/75">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={16} className="text-cyanx" /> Enkripsi sesi &amp; hash bcrypt
            </span>
            <span className="inline-flex items-center gap-2">
              <Lock size={16} className="text-cyanx" /> Token &amp; RFID unik
            </span>
          </div>
        </motion.div>

        <motion.div
          style={reduce ? undefined : { x: smoothPointerX, y: smoothScrollPosition }}
          className="relative mx-auto w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[430px]"
        >
          <motion.div style={reduce ? undefined : { y: smoothPointerY }} className="relative">
            <motion.div
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative aspect-[4/5] overflow-visible"
            >
              <div
                className="absolute -inset-8 -z-10 rounded-[38px] bg-gradient-to-br from-blue-500/35 via-cyan-400/20 to-violet-500/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="absolute inset-0 overflow-hidden rounded-[28px] border border-white/[0.12] bg-navy-800 shadow-[0_35px_90px_-25px_rgba(0,0,0,0.65)]">
                <img
                  src={heroImage}
                  alt="Ilustrasi siswa memilih dengan kotak suara, kartu RFID, dan tanda centang"
                  width={800}
                  height={1000}
                  loading="eager"
                  fetchpriority="high"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#081431]/50 via-transparent to-[#081431]/10"
                  aria-hidden="true"
                />
              </div>

              <motion.div
                animate={reduce ? undefined : { y: [0, -5, 0] }}
                transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                className="absolute -right-3 top-8 w-[150px] rounded-2xl border border-white/20 bg-white/10 p-3.5 text-white shadow-xl backdrop-blur-xl sm:-right-8 sm:w-[178px] sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium text-white/75 sm:text-xs">Partisipasi</span>
                  <span className="text-sm font-bold text-cyan-100 sm:text-base">{participation}%</span>
                </div>
                <div
                  className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"
                  role="progressbar"
                  aria-label="Persentase partisipasi pemilih"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={participation}
                >
                  <motion.div
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${participation}%` }}
                    transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.3 }}
                    className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-400"
                  />
                </div>
              </motion.div>

              <motion.div
                animate={reduce ? undefined : { y: [0, 7, 0] }}
                transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
                className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white shadow-2xl backdrop-blur-xl sm:-left-8 sm:px-5 sm:py-4"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
                  <CheckCircle2 size={23} />
                </span>
                <span>
                  <span className="block text-[10px] font-medium text-white/70 sm:text-xs">Suara Masuk</span>
                  <span className="mt-0.5 block text-xl font-extrabold tracking-tight sm:text-2xl">
                    <AnimatedCounter value={totalVotes} reduceMotion={Boolean(reduce)} />
                  </span>
                </span>
              </motion.div>

              <motion.div
                animate={reduce ? undefined : { x: [0, 4, 0], y: [0, -4, 0] }}
                transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute bottom-[28%] -right-3 flex items-center gap-2 rounded-xl border border-white/20 bg-slate-950/45 px-3 py-2 text-white shadow-xl backdrop-blur-xl sm:-right-7"
              >
                <CreditCard size={16} className="text-cyan-200" />
                <span className="text-[10px] font-semibold sm:text-[11px]">Login RFID siap</span>
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
