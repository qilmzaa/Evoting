import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { AdminSession, VoterSession } from '../lib/types';

interface AuthState {
  ready: boolean;
  admin: AdminSession | null;
  voter: VoterSession | null;
  loginAdmin: (username: string, password: string) => Promise<void>;
  loginVoter: (mode: 'token' | 'rfid', value: string) => Promise<VoterSession>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

interface SessionResponse {
  admin: AdminSession | null;
  voter: { id: number } | null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [voter, setVoter] = useState<VoterSession | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = await api.get<SessionResponse>('/auth/session');
        if (!alive) return;
        if (s.admin) setAdmin(s.admin);
        if (s.voter) {
          try {
            const me = await api.get<VoterSession>('/voting/me');
            if (alive) setVoter(me);
          } catch {
            if (alive) setVoter({ id: s.voter.id, nama: '', kelas: '' });
          }
        }
      } catch {
        /* server belum siap */
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const loginAdmin = useCallback(async (username: string, password: string) => {
    const data = await api.post<AdminSession>('/auth/admin', { username, password });
    setAdmin(data);
  }, []);

  const loginVoter = useCallback(async (mode: 'token' | 'rfid', value: string) => {
    const body = mode === 'token' ? { token: value } : { uid: value };
    const data = await api.post<VoterSession>(`/auth/voter/${mode}`, body);
    setVoter(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAdmin(null);
      setVoter(null);
    }
  }, []);

  return (
    <Ctx.Provider value={{ ready, admin, voter, loginAdmin, loginVoter, logout }}>
      {children}
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
