interface Props {
  className?: string;
  light?: boolean;
}

/** Logo SuaraKita (SVG inline). */
export default function Logo({ className = 'h-9', light = false }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-cyanx shadow-[0_8px_20px_-8px_rgba(47,91,234,0.8)]">
        <svg width="22" height="22" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M18 40V26a6 6 0 0 1 12 0v10a10 10 0 0 0 20 0V24a4 4 0 0 0-8 0v12a6 6 0 0 1-12 0V26a10 10 0 0 0-20 0v14z"
            fill="white"
          />
        </svg>
      </span>
      <span
        className={`text-xl font-extrabold tracking-tight ${
          light ? 'text-white' : 'text-navy dark:text-white'
        }`}
      >
        Suara
        <span className={light ? 'text-[#38BDF8]' : 'text-brand dark:text-cyanx'}>Kita</span>
      </span>
    </span>
  );
}
