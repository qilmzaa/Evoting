import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from './context/AuthContext';
import { AdminRfidProvider } from './context/AdminRfidContext';
import Spinner from './components/ui/Spinner';
import LandingPage from './pages/LandingPage';
import MasukPage from './pages/MasukPage';
import BilikPage from './pages/BilikPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './components/admin/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import CandidatesPage from './pages/admin/CandidatesPage';
import VotersPage from './pages/admin/VotersPage';
import RfidRegistrationPage from './pages/admin/RfidRegistrationPage';
import SettingsPage from './pages/admin/SettingsPage';
import QuickCountPage from './pages/admin/QuickCountPage';
import PrintTokensPage from './pages/admin/PrintTokensPage';

function Page({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

function FullSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-lightbg dark:bg-navy-900">
      <Spinner size="lg" label="Memuat…" />
    </div>
  );
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { ready, admin } = useAuth();
  if (!ready) return <FullSpinner />;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

function RequireVoter({ children }: { children: React.ReactNode }) {
  const { ready, voter } = useAuth();
  if (!ready) return <FullSpinner />;
  if (!voter) return <Navigate to="/masuk" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <Page>
      <RequireAdmin>{children}</RequireAdmin>
    </Page>
  );
}

function VoterRoute({ children }: { children: React.ReactNode }) {
  return (
    <Page>
      <RequireVoter>{children}</RequireVoter>
    </Page>
  );
}

export default function App() {
  const location = useLocation();
  return (
    <AdminRfidProvider>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <Page>
              <LandingPage />
            </Page>
          }
        />
        <Route
          path="/masuk"
          element={
            <Page>
              <MasukPage />
            </Page>
          }
        />
        <Route
          path="/bilik"
          element={
            <VoterRoute>
              <BilikPage />
            </VoterRoute>
          }
        />
        <Route path="/admin/login" element={<Page><AdminLoginPage /></Page>} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="kandidat" element={<CandidatesPage />} />
          <Route path="pemilih" element={<VotersPage />} />
          <Route path="rfid" element={<RfidRegistrationPage />} />
          <Route path="cetak-token" element={<PrintTokensPage />} />
          <Route path="pengaturan" element={<SettingsPage />} />
          <Route path="quick-count" element={<QuickCountPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </AdminRfidProvider>
  );
}
