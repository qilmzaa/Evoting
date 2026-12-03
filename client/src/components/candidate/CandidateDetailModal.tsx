import { CheckCircle2 } from 'lucide-react';
import Modal from '../ui/Modal';
import CandidateAvatar from './CandidateAvatar';
import type { Candidate } from '../../lib/types';

interface Props {
  candidate: Candidate | null;
  onClose: () => void;
}

/** Modal detail visi & misi kandidat. */
export default function CandidateDetailModal({ candidate, onClose }: Props) {
  const missions =
    candidate?.misi
      .split('\n')
      .map((mission) => mission.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, ''))
      .filter(Boolean) ?? [];

  return (
    <Modal open={!!candidate} onClose={onClose} title="Detail Kandidat" wide>
      {candidate && (
        <div>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <CandidateAvatar candidate={candidate} className="h-28 w-28 text-3xl" />
            <div className="text-center sm:text-left">
              <span className="inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand dark:bg-brand/20 dark:text-cyanx">
                Nomor Urut {candidate.nomor_urut}
              </span>
              <h4 className="mt-2 text-2xl font-extrabold text-navy dark:text-white">
                {candidate.nama}
              </h4>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {candidate.kelas}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <section className="rounded-2xl bg-lightbg p-4 dark:bg-navy-700/50">
              <h5 className="mb-2 flex items-center gap-2 font-bold text-navy dark:text-white">
                <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" /> Visi
              </h5>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {candidate.visi}
              </p>
            </section>
            <section className="rounded-2xl bg-lightbg p-4 dark:bg-navy-700/50">
              <h5 className="mb-2 flex items-center gap-2 font-bold text-navy dark:text-white">
                <span className="h-2 w-2 rounded-full bg-cyanx" aria-hidden="true" /> Misi
              </h5>
              <ul className="space-y-2">
                {missions.map((mission, i) => (
                  <li key={i} className="flex gap-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand" />
                    <span>{mission}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <button onClick={onClose} className="btn-ghost mt-6 w-full">
            Tutup
          </button>
        </div>
      )}
    </Modal>
  );
}
