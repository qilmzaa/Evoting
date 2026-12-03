import { ClipboardCheck, LayoutList, BadgeCheck, Database } from 'lucide-react';
import Reveal from '../ui/Reveal';

const steps = [
  {
    icon: ClipboardCheck,
    title: 'Login',
    desc: 'Masuk menggunakan token unik atau tempelkan kartu RFID di halaman /masuk.',
  },
  {
    icon: LayoutList,
    title: 'Lihat Kandidat',
    desc: 'Pelajari visi dan misi seluruh kandidat di bilik suara digital.',
  },
  {
    icon: BadgeCheck,
    title: 'Konfirmasi',
    desc: 'Pilih satu kandidat lalu konfirmasi pilihan Anda pada modal dialog.',
  },
  {
    icon: Database,
    title: 'Suara Tersimpan',
    desc: 'Suara tercatat permanen — sesi berakhir otomatis setelah selesai.',
  },
];

/** Stepper 4 langkah "Cara Memilih". */
export default function HowToVote() {
  return (
    <section id="cara-memilih" className="scroll-mt-24 bg-white py-20 dark:bg-navy-800/40 lg:py-28">
      <div className="container-x">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand dark:text-cyanx">
            Cara Memilih
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl dark:text-white">
            Empat langkah, selesai dalam satu menit
          </h2>
        </Reveal>

        <ol className="relative mt-14 grid gap-8 md:grid-cols-4">
          {/* Garis penghubung (desktop) */}
          <span
            className="absolute left-0 right-0 top-9 hidden h-0.5 bg-gradient-to-r from-brand/10 via-brand/40 to-cyanx/40 md:block"
            aria-hidden="true"
          />
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1} className="relative">
              <li className="text-center">
                <span className="relative z-10 mx-auto grid h-[72px] w-[72px] place-items-center rounded-3xl bg-lightbg text-brand shadow-soft ring-8 ring-white dark:bg-navy-800 dark:text-cyanx dark:ring-navy-900">
                  <s.icon size={30} strokeWidth={1.7} />
                  <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-extrabold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-5 text-base font-bold text-navy dark:text-white">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-[220px] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {s.desc}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
