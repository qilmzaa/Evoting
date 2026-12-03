import { motion, useReducedMotion } from 'framer-motion';
import { Check, Eye } from 'lucide-react';
import type { Candidate } from '../../lib/types';
import CandidateAvatar from './CandidateAvatar';

interface Props {
  candidate: Candidate;
  selected?: boolean;
  onSelect?: () => void;
  onDetail?: () => void;
  disabled?: boolean;
}

/** Kartu kandidat untuk bilik suara & landing. */
export default function CandidateCard({
  candidate,
  selected = false,
  onSelect,
  onDetail,
  disabled = false,
}: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      whileHover={reduce || disabled ? undefined : { y: -6 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={`relative flex flex-col rounded-3xl bg-white p-5 shadow-soft transition dark:bg-navy-800 ${
        selected
          ? 'ring-4 ring-brand'
          : 'ring-1 ring-navy/5 hover:shadow-lift dark:ring-white/10'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-navy text-sm font-extrabold text-white dark:bg-brand">
        {candidate.nomor_urut}
      </span>

      <div className="flex items-center gap-4">
        <CandidateAvatar candidate={candidate} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-navy dark:text-white">{candidate.nama}</h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{candidate.kelas}</p>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-navy dark:text-white">Visi: </span>
        {candidate.visi}
      </p>

      <div className="mt-4 flex gap-2">
        {onSelect && (
          <button
            onClick={onSelect}
            disabled={disabled}
            className={`flex-1 rounded-2xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              selected
                ? 'bg-brand text-white shadow-[0_10px_24px_-10px_rgba(47,91,234,0.8)]'
                : 'bg-lightbg text-navy hover:bg-brand/10 hover:text-brand dark:bg-white/5 dark:text-slate-100 dark:hover:bg-brand/20'
            }`}
          >
            {selected ? (
              <span className="inline-flex items-center gap-1.5">
                <Check size={16} /> Dipilih
              </span>
            ) : (
              'Pilih Kandidat'
            )}
          </button>
        )}
        {onDetail && (
          <button
            onClick={onDetail}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-navy/10 text-slate-500 transition hover:border-brand hover:text-brand dark:border-white/10 dark:text-slate-400"
            aria-label={`Lihat detail ${candidate.nama}`}
          >
            <Eye size={18} />
          </button>
        )}
      </div>
    </motion.article>
  );
}
