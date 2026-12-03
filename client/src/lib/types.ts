export interface Candidate {
  id: number;
  nomor_urut: number;
  nama: string;
  kelas: string;
  foto: string | null;
  visi: string;
  misi: string;
  jumlah_suara?: number;
  pemilih_id?: number | null;
}

export interface Voter {
  id: number;
  nama: string;
  kelas: string;
  token: string;
  rfid_uid: string | null;
  status_memilih: 0 | 1;
}

export interface VoterSession {
  id: number;
  nama: string;
  kelas: string;
}

export interface AdminSession {
  id: number;
  username: string;
}

export interface Dashboard {
  total_pemilih: number;
  sudah_memilih: number;
  belum_memilih: number;
  total_suara: number;
  persentase: number;
  status_pemilihan: 'dibuka' | 'ditutup';
}

export interface PublicStats {
  total_pemilih: number;
  sudah_memilih: number;
  persentase: number;
}

export interface QuickCountCandidate {
  id: number;
  nomor_urut: number;
  nama: string;
  kelas: string;
  foto: string | null;
  jumlah_suara: number;
  persentase: number;
}

export interface QuickCountResult {
  total_suara: number;
  kandidat: QuickCountCandidate[];
  pemenang: { id: number; nama: string; nomor_urut: number }[] | null;
  seri: boolean;
}

export type StatusPemilihan = 'dibuka' | 'ditutup';
