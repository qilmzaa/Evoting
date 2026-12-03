import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Vote } from 'lucide-react';
import Logo from '../ui/Logo';
import ThemeToggle from '../ui/ThemeToggle';
import { AnimatePresence, motion } from 'framer-motion';

const links = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#fitur', label: 'Fitur' },
  { href: '#cara-memilih', label: 'Cara Memilih' },
  { href: '#kandidat', label: 'Kandidat' },
  { href: '#kontak', label: 'Kontak' },
];

/** Navbar sticky transparan → solid saat scroll, hamburger di mobile. */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/85 shadow-glass backdrop-blur-xl dark:bg-navy-900/85'
          : 'bg-transparent'
      }`}
    >
      <nav className="container-x flex h-20 items-center justify-between">
        <a href="#beranda" aria-label="SuaraKita beranda">
          <Logo light={!scrolled} />
        </a>

        <ul className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className={`text-sm font-semibold transition hover:text-brand ${
                  scrolled ? 'text-navy dark:text-slate-200' : 'text-white/90'
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2.5">
          <ThemeToggle onDark={!scrolled} />
          <Link
            to="/masuk"
            className="hidden rounded-2xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(47,91,234,0.9)] transition hover:-translate-y-0.5 hover:bg-brand-600 sm:inline-flex"
          >
            Masuk Memilih
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
            className={`grid h-11 w-11 place-items-center rounded-xl lg:hidden ${
              scrolled || open
                ? 'bg-navy/5 text-navy dark:bg-white/10 dark:text-white'
                : 'bg-white/10 text-white backdrop-blur'
            }`}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-navy/10 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-navy-900/95 lg:hidden"
          >
            <ul className="container-x flex flex-col gap-1 py-4">
              {links.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-4 py-3 text-base font-semibold text-navy transition hover:bg-brand/10 hover:text-brand dark:text-slate-100 dark:hover:bg-white/5"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/masuk"
                  onClick={() => setOpen(false)}
                  className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-semibold text-white"
                >
                  <Vote size={17} /> Masuk Memilih
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
