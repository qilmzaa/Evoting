import { useState } from 'react';
import { Users, Eye } from 'lucide-react';
import Reveal from '../ui/Reveal';
import CandidateCard from '../candidate/CandidateCard';
import CandidateDetailModal from '../candidate/CandidateDetailModal';
import Spinner from '../ui/Spinner';
import type { Candidate } from '../../lib/types';

interface Props {
  candidates: Candidate[];
  loading: boolean;
}

/** Seksion "Kandidat" di landing (tanpa hasil suara). */
export default function CandidatesSection({ candidates, loading }: Props) {
  const [detail, setDetail] = useState<Candidate | null>(null);

  return (
    <section id="kandidat" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-x">
        <Reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand dark:text-cyanx">
              Kandidat
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl dark:text-white">
              Kenali calon pemimpinmu
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300">
              Pelajari visi dan misi mereka sebelum hari pemilihan. (Hasil perolehan suara tidak
              ditampilkan sebelum pemilihan ditutup.)
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-navy shadow-soft dark:bg-navy-800 dark:text-white">
            <Users size={16} className="text-brand" /> {candidates.length} Kandidat
          </span>
        </Reveal>

        <div className="mt-10">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner label="Memuat kandidat…" />
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {candidates.map((c, i) => (
                <Reveal key={c.id} delay={i * 0.08} className="h-full">
                  <div className="h-full">
                    <CandidateCard candidate={c} onDetail={() => setDetail(c)} />
                  </div>
                </Reveal>
              ))}
              {!candidates.length && (
                <div className="col-span-full rounded-3xl border border-dashed border-navy/20 bg-white p-10 text-center text-slate-500 dark:border-white/15 dark:bg-navy-800 dark:text-slate-400">
                  Belum ada kandidat terdaftar.
                </div>
              )}
            </div>
          )}
        </div>

        <Reveal className="mt-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Klik tombol <Eye size={14} className="inline" /> untuk melihat visi &amp; misi lengkap.
          </p>
        </Reveal>
      </div>

      <CandidateDetailModal candidate={detail} onClose={() => setDetail(null)} />
    </section>
  );
}
