import { useEffect, useState } from 'react';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import FloatingCards from '../components/landing/FloatingCards';
import Features from '../components/landing/Features';
import HowToVote from '../components/landing/HowToVote';
import CandidatesSection from '../components/landing/CandidatesSection';
import StatsSection from '../components/landing/StatsSection';
import CTAFooter from '../components/landing/CTAFooter';
import { api } from '../lib/api';
import type { Candidate, PublicStats, StatusPemilihan } from '../lib/types';

export default function LandingPage() {
  const [status, setStatus] = useState<StatusPemilihan | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [s, c, st] = await Promise.allSettled([
        api.get<{ status_pemilihan: StatusPemilihan }>('/status'),
        api.get<Candidate[]>('/candidates'),
        api.get<PublicStats>('/stats'),
      ]);
      if (!alive) return;
      if (s.status === 'fulfilled') setStatus(s.value.status_pemilihan);
      if (c.status === 'fulfilled') setCandidates(c.value);
      if (st.status === 'fulfilled') setStats(st.value);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip">
      <Navbar />
      <main>
        <Hero status={status} stats={stats} />
        <FloatingCards />
        <Features />
        <HowToVote />
        <CandidatesSection candidates={candidates} loading={loading} />
        <StatsSection stats={stats} />
        <CTAFooter status={status} />
      </main>
    </div>
  );
}
