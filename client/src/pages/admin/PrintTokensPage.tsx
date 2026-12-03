import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Reveal from '../../components/ui/Reveal';
import { api } from '../../lib/api';
import type { Voter } from '../../lib/types';

/** Halaman cetak daftar token pemilih. */
export default function PrintTokensPage() {
  const [list, setList] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Voter[]>('/admin/voters')
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Kontrol (tidak tercetak) */}
      <div className="no-print">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-navy dark:text-white">
                Cetak Daftar Token
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Bagikan token ini kepada pemilih — {list.length} baris.
              </p>
            </div>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer size={16} /> Cetak / Simpan PDF
            </button>
          </div>
        </Reveal>
        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      </div>

      {/* Area cetak */}
      <div className="rounded-3xl bg-white p-6 shadow-soft print:shadow-none print:p-0 dark:bg-navy-800">
        <div className="mb-5 border-b-2 border-navy pb-4 print:border-black">
          <h2 className="text-lg font-extrabold text-navy print:text-black dark:text-white">
            Daftar Token Pemilih — Pemilihan Ketua Organisasi Sekolah
          </h2>
          <p className="text-sm text-slate-500 print:text-black/70">
            Cetak: {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner label="Memuat data…" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm print:min-w-0">
              <thead>
                <tr className="border-b border-navy/20 text-xs uppercase tracking-wider text-slate-600 print:border-black">
                  <th className="px-3 py-3 font-bold">No</th>
                  <th className="px-3 py-3 font-bold">Nama</th>
                  <th className="px-3 py-3 font-bold">Kelas</th>
                  <th className="px-3 py-3 font-bold">Token</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((v, i) => (
                  <tr key={v.id} className="border-b border-navy/10 print:border-black/30">
                    <td className="px-3 py-2.5 text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2.5 font-semibold text-navy print:text-black dark:text-white">
                      {v.nama}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{v.kelas}</td>
                    <td className="px-3 py-2.5 font-mono text-base font-extrabold tracking-[0.15em] text-brand print:text-black dark:text-cyanx">
                      {v.token}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-500">
                      {v.status_memilih ? 'Sudah memilih' : 'Belum memilih'}
                    </td>
                  </tr>
                ))}
                {!list.length && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                      Belum ada pemilih.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-6 text-xs text-slate-400 print:text-black/60">
          Catatan: token bersifat rahasia. Jangan bagikan ke selain pemiliknya. Hapus token yang
          hilang dengan fitur “Buat Ulang Token”.
        </p>
      </div>
    </div>
  );
}
