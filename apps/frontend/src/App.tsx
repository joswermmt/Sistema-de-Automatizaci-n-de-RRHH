import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { lazy, Suspense } from 'react';

// Auth & Layout
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';

// Páginas (lazy loading)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const VacantesPublicasPage = lazy(() => import('./pages/public/VacantesPublicasPage'));

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminVacantesPage = lazy(() => import('./pages/admin/AdminVacantesPage'));
const AdminCandidatosPage = lazy(() => import('./pages/admin/AdminCandidatosPage'));
const AdminCursosPage = lazy(() => import('./pages/admin/AdminCursosPage'));
const AdminEvaluacionesPage = lazy(() => import('./pages/admin/AdminEvaluacionesPage'));
const AdminReportesPage = lazy(() => import('./pages/admin/AdminReportesPage'));
const AdminUsuariosPage = lazy(() => import('./pages/admin/AdminUsuariosPage'));
const AdminOrganizacionPage = lazy(() => import('./pages/admin/AdminOrganizacionPage'));
const AdminPostulacionesPage = lazy(() => import('./pages/admin/AdminPostulacionesPage'));

// Candidato
const CandidatoDashboard = lazy(() => import('./pages/candidato/CandidatoDashboard'));
const CandidatoPerfilPage = lazy(() => import('./pages/candidato/CandidatoPerfilPage'));
const CandidatoCursosPage = lazy(() => import('./pages/candidato/CandidatoCursosPage'));
const CandidatoEvaluacionesPage = lazy(() => import('./pages/candidato/CandidatoEvaluacionesPage'));
const VacanteDetallePage = lazy(() => import('./pages/public/VacanteDetallePage'));

// Notificaciones
const NotificacionesPage = lazy(() => import('./pages/NotificacionesPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

const Loader = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
    <div className="spinner" style={{ width: 36, height: 36 }} />
  </div>
);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Loader />}>
            <Routes>
              {/* ── Rutas públicas ──────────────────────────────────── */}
              <Route path="/" element={<Navigate to="/vacantes" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registro" element={<RegisterPage />} />
              <Route path="/vacantes" element={<VacantesPublicasPage />} />
              <Route path="/vacantes/:id" element={<VacanteDetallePage />} />

              {/* ── Rutas protegidas con layout ─────────────────────── */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/notificaciones" element={<NotificacionesPage />} />
                </Route>
              </Route>

              {/* ── Admin ───────────────────────────────────────────── */}
              <Route element={<ProtectedRoute roles={['Administrador']} />}>
                <Route element={<AppLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/candidatos" element={<AdminCandidatosPage />} />
                  <Route path="/admin/vacantes" element={<AdminVacantesPage />} />
                  <Route path="/admin/vacantes/:vacanteId/postulaciones" element={<AdminPostulacionesPage />} />
                  <Route path="/admin/cursos" element={<AdminCursosPage />} />
                  <Route path="/admin/evaluaciones" element={<AdminEvaluacionesPage />} />
                  <Route path="/admin/reportes" element={<AdminReportesPage />} />
                  <Route path="/admin/usuarios" element={<AdminUsuariosPage />} />
                  <Route path="/admin/organizacion" element={<AdminOrganizacionPage />} />
                </Route>
              </Route>

              {/* ── Candidato ───────────────────────────────────────── */}
              <Route element={<ProtectedRoute roles={['Candidato']} />}>
                <Route element={<AppLayout />}>
                  <Route path="/candidato/dashboard" element={<CandidatoDashboard />} />
                  <Route path="/candidato/perfil" element={<CandidatoPerfilPage />} />
                  <Route path="/candidato/cursos" element={<CandidatoCursosPage />} />
                  <Route path="/candidato/evaluaciones" element={<CandidatoEvaluacionesPage />} />
                </Route>
              </Route>

              {/* ── Catchall ────────────────────────────────────────── */}
              <Route path="/unauthorized" element={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ fontSize: '4rem' }}>🚫</div>
                  <h2>Acceso no autorizado</h2>
                  <p style={{ color: 'var(--color-text-secondary)' }}>No tienes permisos para ver esta página.</p>
                  <a href="/" className="btn btn-primary">Volver al inicio</a>
                </div>
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'white',
              color: '#0F172A',
              border: '1px solid #E2E8F0',
              borderRadius: '10px',
              fontSize: '0.875rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
            },
            success: { iconTheme: { primary: '#22C55E', secondary: 'white' } },
            error: { iconTheme: { primary: '#EF4444', secondary: 'white' } },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
