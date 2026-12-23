import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { InformationPage } from './pages/InformationPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { HoursAndCertificatesPage } from './pages/HoursAndCertificatesPage';
import { ProfilePage } from './pages/ProfilePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminPortal } from './pages/AdminPortal';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading your volunteer session...</div>;
  }
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="*" element={<VolunteerPortal />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

function VolunteerPortal() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (
    localStorage.getItem('vms_volunteer_theme') === 'dark' ? 'dark' : 'light'
  ));

  useEffect(() => {
    localStorage.setItem('vms_volunteer_theme', theme);
  }, [theme]);

  return (
    <div className={`volunteer-theme flex min-h-screen flex-col bg-slate-50 ${theme === 'dark' ? 'volunteer-theme-dark' : ''}`}>
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-8 sm:px-6 md:pb-8 lg:px-8">
        <Routes>
          <Route path="/" element={<OpportunitiesPage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route path="/opportunities/:slug" element={<OpportunityDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/about" element={<InformationPage />} />
          <Route path="/contact" element={<InformationPage />} />
          <Route path="/help" element={<InformationPage />} />
          <Route path="/faq" element={<InformationPage />} />
          <Route path="/privacy" element={<InformationPage />} />
          <Route path="/terms" element={<InformationPage />} />
          <Route
            path="/applications"
            element={
              <ProtectedRoute>
                <ApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hours"
            element={
              <ProtectedRoute>
                <HoursAndCertificatesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
