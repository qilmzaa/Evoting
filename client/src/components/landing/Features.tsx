import { useState } from 'react';
import { ShieldCheck, Zap, Scale, BarChart3 } from 'lucide-react';
import Reveal from '../ui/Reveal';
import Modal from '../ui/Modal';

const features = [
  {
    icon: ShieldCheck,
    title: 'Aman',
    desc: 'Sesi terenkripsi, password ter-hash bcrypt, dan pembatasan ketat satu suara per pemilih.',
    detail:
      'Setiap sesi disimpan pada cookie httpOnly SameSite Strict. Query database selalu bersifat berparameter, endpoint login dibatasi rate limit, dan server dilindungi helmet. Voting memakai transaksi database dengan penguncian baris sehingga ganda klik maupun serangan serentak tidak menggandakan suara.',
  },
  {
    icon: Zap,
    title: 'Cepat',
    desc: 'Login token/RFID sepersekian detik — bilik suara siap tanpa menunggu antrean.',
    detail:
      'Reader RFID bertipe keyboard-wedge langsung mengetik UID lalu Enter. Sistem memvalidasi dan membuka bilik suara dalam satu request. Pemilih cukup memilih satu kandidat, mengonfirmasi, dan selesai.',
  },
  {
    icon: Scale,
    title: 'Transparan',
    desc: 'Aturan main jelas: hasil hanya terbuka setelah pemilihan ditutup panitia.',
    detail:
      'Quick count dikunci di sisi server selama pemilihan berlangsung — bukan sekadar disembunyikan di menu. Setelah ditutup, hasil rekapitulasi lengkap dengan persentase, grafik, dan penentuan pemenang (termasuk kasus seri) dapat diakses admin.',
  },
  {
    icon: BarChart3,
    title: 'Real-time',
    desc: 'Dashboard admin menampilkan progres partisipasi secara langsung.',
    detail:
      'Kartu statistik dashboard menampilkan total pemilih, sudah memilih, belum memilih, dan persentase partisipasi dengan progress bar yang diperbarui setiap kali halaman dimuat.',
  },
];

/** "Fitur Utama" — 4 kolom ikon outline + tombol Detail. */
export default function Features() {
  const [active, setActive] = useState<(typeof features)[number] | null>(null);

  return (
    <section id="fitur" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-x">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand dark:text-cyanx">
            Fitur Utama
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl dark:text-white">
            Dibangun untuk pemilihan yang bersih &amp; meyakinkan
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300">
            Empat pilar yang membuat SuaraKita bisa dipercaya seluruh warga sekolah.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08}>
              <article className="group h-full rounded-3xl border border-navy/10 bg-white p-6 transition duration-300 hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-lift dark:border-white/10 dark:bg-navy-800">
                <span className="grid h-14 w-14 place-items-center rounded-2xl border border-brand/25 bg-brand/5 text-brand transition group-hover:bg-brand group-hover:text-white dark:border-cyanx/30 dark:bg-cyanx/10 dark:text-cyanx dark:group-hover:bg-cyanx dark:group-hover:text-navy-900">
                  <f.icon size={26} strokeWidth={1.6} />
                </span>
                <h3 className="mt-5 text-lg font-bold text-navy dark:text-white">{f.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {f.desc}
                </p>
                <button
                  onClick={() => setActive(f)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-navy/10 px-3.5 py-2 text-xs font-bold text-navy transition hover:border-brand hover:text-brand dark:border-white/15 dark:text-slate-200"
                >
                  Detail <span aria-hidden="true">→</span>
                </button>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      <Modal open={!!active} onClose={() => setActive(null)} title={active?.title}>
        {active && (
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand dark:bg-cyanx/10 dark:text-cyanx">
              <active.icon size={26} strokeWidth={1.6} />
            </span>
            <p className="mt-4 leading-relaxed text-slate-700 dark:text-slate-300">{active.detail}</p>
            <button onClick={() => setActive(null)} className="btn-primary mt-5 w-full">
              Mengerti
            </button>
          </div>
        )}
      </Modal>
    </section>
  );
}
