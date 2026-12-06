import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ProtectedRoute from './components/ProtectedRoute';
import useUIStore from './store/useUIStore';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';

const Dashboard = lazy(() => import('./components/Dashboard'));
const SearchFTS = lazy(() => import('./components/SearchFTS'));
const Explorer = lazy(() => import('./components/Explorer'));
const DocumentDetail = lazy(() => import('./components/DocumentDetail'));
const Upload = lazy(() => import('./components/Upload'));
const PredictorML = lazy(() => import('./components/PredictorML'));
const Monitoring = lazy(() => import('./components/Monitoring'));
const PipelineAdmin = lazy(() => import('./components/PipelineAdmin'));
const LandingPage = lazy(() => import('./components/LandingPage'));

const Login = lazy(() => import('./pages/Login'));
const Profile = lazy(() => import('./pages/Profile'));
const Users = lazy(() => import('./pages/Users'));
const Audit = lazy(() => import('./pages/Audit'));
const NotFound = lazy(() => import('./pages/errors/NotFound'));
const Forbidden = lazy(() => import('./pages/errors/Forbidden'));
const ServerError = lazy(() => import('./pages/errors/ServerError'));

const LoadingFallback = () => (
  <div className="flex h-screen w-full flex-col items-center justify-center bg-[#f6f6f6] dark:bg-[#161616]">
    <div className="w-10 h-10 border-4 border-[#000091] dark:border-[#cacafb] border-t-transparent rounded-full animate-spin"></div>
    <span className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#000091] dark:text-[#cacafb]">
      Chargement du système souverain…
    </span>
  </div>
);

const LayoutWrapper = ({ children }) => {
  const location = useLocation();
  const isPublicPage = ['/', '/login', '/404', '/403', '/500'].includes(location.pathname);
  useKeyboardShortcuts();

  if (isPublicPage) {
    return <Suspense fallback={<LoadingFallback />}>{children}</Suspense>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f6f6f6] dark:bg-[#161616] text-[#161616] dark:text-[#f6f6f6] font-sans selection:bg-[#000091] selection:text-white">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full">
            <Suspense fallback={<LoadingFallback />}>
              {children}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

function App() {
  const isDarkMode = useUIStore((state) => state.isDarkMode);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  return (
    <Router>
      <Toaster richColors position="bottom-right" />
      <LayoutWrapper>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/404" element={<NotFound />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="/500" element={<ServerError />} />

          {/* 1. Routes accessibles à tous les rôles authentifiés (Lecteur, Analyste, Admin) */}
          <Route element={<ProtectedRoute allowedRoles={['reader', 'analyst', 'admin']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/search" element={<SearchFTS />} />
            <Route path="/document/:numero" element={<DocumentDetail />} />
            <Route path="/documents/:id" element={<DocumentDetail />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/profile" element={<Profile />} />
          </Route>


          {/* 2. Routes réservées aux Analystes et Administrateurs (Traitement & IA) */}
          <Route element={<ProtectedRoute allowedRoles={['analyst', 'admin']} />}>
            <Route path="/upload" element={<Upload />} />
            <Route path="/ml" element={<PredictorML />} />
          </Route>

          {/* 3. Routes exclusives à l'Administrateur (Supervision, Console Pipeline, Gouvernance) */}
          <Route element={<ProtectedRoute requireAdmin={true} />}>
            <Route path="/monitoring" element={<Monitoring />} />
            <Route path="/pipeline" element={<PipelineAdmin />} />
            <Route path="/users" element={<Users />} />
            <Route path="/audit" element={<Audit />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </LayoutWrapper>
    </Router>
  );
}

export default App;
