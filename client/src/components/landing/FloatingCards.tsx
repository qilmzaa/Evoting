import { KeyRound, CreditCard, Users } from 'lucide-react';
import Reveal from '../ui/Reveal';

const items = [
  {
    icon: KeyRound,
    title: 'Login Token',
    desc: 'Masukkan kode unik 6 karakter yang dibagikan panitia — cepat dan tanpa antre.',
    color: 'from-brand to-brand-400',
  },
  {
    icon: CreditCard,
    title: 'Login Kartu RFID',
    desc: 'Tempelkan kartu RFID pada reader — sesi langsung terbuka dalam sekejap.',
    color: 'from-cyanx to-sky-500',
  },
  {
    icon: Users,
    title: 'Satu Suara Satu Pemilih',
    desc: 'Sistem menjamin setiap siswa hanya dapat memilih sekali sepanjang pemilihan.',
    color: 'from-indigo-500 to-brand',
  },
];

/** 3 kartu melayang menimpa batas bawah hero. */
export default function FloatingCards() {
  return (
    <section className="relative z-20 -mt-16 lg:-mt-20" aria-label="Keunggulan masuk memilih">
      <div className="container-x">
        <div className="grid gap-5 md:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.title} delay={i * 0.1}>
              <article className="group h-full rounded-3xl bg-white/95 p-6 shadow-lift backdrop-blur-xl transition duration-300 hover:-translate-y-2 dark:bg-navy-800/95">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${it.color} text-white shadow-[0_12px_24px_-12px_rgba(47,91,234,0.9)]`}
                >
                  <it.icon size={22} />
                </span>
                <h3 className="mt-4 text-lg font-bold text-navy dark:text-white">{it.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {it.desc}
                </p>
                <a
                  href="#fitur"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand transition hover:gap-2.5 dark:text-cyanx"
                >
                  Pelajari <span aria-hidden="true">→</span>
                </a>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
