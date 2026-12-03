import type { Candidate } from '../../lib/types';

type AvatarCandidate = Pick<Candidate, 'nomor_urut' | 'nama' | 'foto'>;

const palettes = [
  'from-brand to-cyanx',
  'from-indigo-500 to-sky-400',
  'from-navy-600 to-brand',
  'from-cyanx to-emerald-400',
];

function initials(nama: string) {
  return nama
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/** Foto kandidat — placeholder gradien lokal bila belum ada foto. */
export default function CandidateAvatar({
  candidate,
  className = 'h-24 w-24 text-2xl',
}: {
  candidate: AvatarCandidate;
  className?: string;
}) {
  const palette = palettes[candidate.nomor_urut % palettes.length];
  if (candidate.foto) {
    return (
      <img
        src={candidate.foto}
        alt={`Foto ${candidate.nama}`}
        className={`${className} rounded-2xl object-cover ring-4 ring-white shadow-soft dark:ring-navy-700`}
        loading="lazy"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
    );
  }
  return (
    <div
      aria-label={`Foto ${candidate.nama} (placeholder)`}
      className={`${className} grid place-items-center rounded-2xl bg-gradient-to-br ${palette} font-extrabold text-white ring-4 ring-white shadow-soft dark:ring-navy-700`}
    >
      {initials(candidate.nama)}
    </div>
  );
}
