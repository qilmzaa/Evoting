import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/** Toggle dark mode. */
export default function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      className={`grid h-10 w-10 place-items-center rounded-full transition ${
        onDark
          ? 'bg-white/10 text-white hover:bg-white/20'
          : 'bg-white text-navy shadow-soft hover:shadow-lift dark:bg-white/10 dark:text-white'
      }`}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
