import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { SchoolProvider } from './context/SchoolContext';
import { useSchool } from './context/useSchool';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Toast from './components/ui/Toast';

import HomePage from './pages/HomePage';
import NewsPage from './pages/NewsPage';
import LeadershipPage from './pages/LeadershipPage';
import TeachersPage from './pages/TeachersPage';
import GalleryPage from './pages/GalleryPage';
import AdmissionPage from './pages/AdmissionPage';
import StudentPortalPage from './pages/StudentPortalPage';
import ContactPage from './pages/ContactPage';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
};

const AppShell = () => {
  const { toast, hideToast } = useSchool();

  return (
    <div className="min-h-screen flex flex-col bg-background text-slate-900 font-sans selection:bg-gold selection:text-white">
      <ScrollToTop />
      <Navbar />

      <main className="flex-1">
        <Routes>
          {/* Main Section (tenant_id = 8) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/leadership" element={<LeadershipPage />} />
          <Route path="/teachers" element={<TeachersPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/admission" element={<AdmissionPage />} />
          <Route path="/portal" element={<StudentPortalPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* Alias paths under /newton-academy (tenant_id = 8) */}
          <Route path="/newton-academy" element={<HomePage />} />
          <Route path="/newton-academy/news" element={<NewsPage />} />
          <Route path="/newton-academy/leadership" element={<LeadershipPage />} />
          <Route path="/newton-academy/teachers" element={<TeachersPage />} />
          <Route path="/newton-academy/gallery" element={<GalleryPage />} />
          <Route path="/newton-academy/admission" element={<AdmissionPage />} />
          <Route path="/newton-academy/portal" element={<StudentPortalPage />} />
          <Route path="/newton-academy/contact" element={<ContactPage />} />

          {/* Junior Section (tenant_id = 21) */}
          <Route path="/newton-academy-junior-section" element={<HomePage />} />
          <Route path="/newton-academy-junior-section/news" element={<NewsPage />} />
          <Route path="/newton-academy-junior-section/leadership" element={<LeadershipPage />} />
          <Route path="/newton-academy-junior-section/teachers" element={<TeachersPage />} />
          <Route path="/newton-academy-junior-section/gallery" element={<GalleryPage />} />
          <Route path="/newton-academy-junior-section/admission" element={<AdmissionPage />} />
          <Route path="/newton-academy-junior-section/portal" element={<StudentPortalPage />} />
          <Route path="/newton-academy-junior-section/contact" element={<ContactPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />

      <Toast
        isVisible={toast.isVisible}
        message={toast.message}
        type={toast.type}
        onClose={hideToast}
      />
    </div>
  );
};

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <SchoolProvider>
          <AppShell />
        </SchoolProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
