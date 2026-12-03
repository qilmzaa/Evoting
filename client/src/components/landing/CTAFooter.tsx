import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import Logo from '../ui/Logo';
import Reveal from '../ui/Reveal';
import type { StatusPemilihan } from '../../lib/types';

/** Band CTA gelap + Footer (memuat seksi #kontak). */
export default function CTAFooter({ status }: { status: StatusPemilihan | null }) {
  const opened = status === 'dibuka';
  return (
    <>
      <section className="container-x pb-20 pt-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 px-8 py-14 text-center shadow-lift sm:px-14">
            <div
              className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/40 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-cyanx/25 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative z-10 mx-auto max-w-2xl">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
                  opened ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/10 text-white/80'
                }`}
              >
                <ShieldCheck size={14} /> Status: {opened ? 'Dibuka' : 'Ditutup'}
              </span>
              <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Siap menyuarakan pilihanmu?
              </h2>
              <p className="mt-4 text-white/70">
                Masuk sekarang dengan token atau kartu RFID, dan selesaikan hak pilihmu dalam satu
                menit.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                <Link to="/masuk" className="btn-primary px-7 py-4 text-base">
                  Mulai Memilih <ArrowRight size={18} />
                </Link>
                <Link to="/admin/login" className="btn-outline px-7 py-4 text-base">
                  Login Admin
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <footer id="kontak" className="scroll-mt-24 bg-navy-900 pt-16 text-slate-300">
        <div className="container-x">
          <div className="grid gap-10 pb-12 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <Logo light />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
                Platform e-voting pemilihan ketua organisasi sekolah — aman, cepat, dan transparan
                untuk seluruh warga sekolah.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">Menu</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  ['#beranda', 'Beranda'],
                  ['#fitur', 'Fitur'],
                  ['#cara-memilih', 'Cara Memilih'],
                  ['#kandidat', 'Kandidat'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <a href={href} className="transition hover:text-cyanx">
                      {label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link to="/masuk" className="font-semibold text-cyanx transition hover:underline">
                    Masuk Memilih
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">Tautan</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/admin/login" className="transition hover:text-cyanx">
                    Login Admin
                  </Link>
                </li>
                <li>
                  <a href="#statistik" className="transition hover:text-cyanx">
                    Statistik Partisipasi
                  </a>
                </li>
                <li>
                  <a href="#kontak" className="transition hover:text-cyanx">
                    Kontak Panitia
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">Kontak</h4>
              <ul className="mt-4 space-y-3 text-sm">
                <li className="flex items-start gap-3">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-cyanx" />
                  Jl. Pendidikan No. 1, Sekolah Kita, Indonesia
                </li>
                <li className="flex items-center gap-3">
                  <Mail size={16} className="shrink-0 text-cyanx" />
                  panitia@sekolah.sch.id
                </li>
                <li className="flex items-center gap-3">
                  <Phone size={16} className="shrink-0 text-cyanx" />
                  (021) 555-0123
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} SuaraKita — E-Voting Organisasi Sekolah.</p>
            <p>Dibangun dengan React, Express &amp; MySQL.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
