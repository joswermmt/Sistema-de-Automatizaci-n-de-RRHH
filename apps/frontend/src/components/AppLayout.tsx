import { Outlet } from 'react-router-dom';
import { Bell, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export function AppLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Cerrar sidebar al cambiar de ruta en móvil
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Query de notificaciones no leídas
  const { data: unread } = useQuery({
    queryKey: ['notif-count'],
    queryFn: async () => {
      const { data } = await api.get('/notificaciones/no-leidas/count');
      return data.count as number;
    },
    refetchInterval: 30000, // cada 30 segundos
    enabled: !!user,
  });

  return (
    <div className="layout">
      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <Sidebar />
      </div>

      {/* Overlay para móvil */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 49,
          }}
        />
      )}

      {/* Contenido principal */}
      <div className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Botón hamburguesa (solo móvil) */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                display: 'none',
                padding: '0.375rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                background: 'none',
                cursor: 'pointer',
                alignItems: 'center',
              }}
              id="menu-toggle"
              className="mobile-menu-btn"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <div>
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>
                Bienvenido, {user?.nombre}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Campana de notificaciones */}
            <a
              href="/notificaciones"
              style={{ position: 'relative', display: 'flex', padding: '0.5rem' }}
              title="Notificaciones"
            >
              <Bell size={20} color="var(--color-text-secondary)" />
              {(unread ?? 0) > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 16,
                    height: 16,
                    background: 'var(--color-error)',
                    color: 'white',
                    borderRadius: '50%',
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {unread! > 9 ? '9+' : unread}
                </span>
              )}
            </a>

            {/* Avatar */}
            <div className="avatar" title={`${user?.nombre} ${user?.apellido}`}>
              {user?.nombre?.[0]}{user?.apellido?.[0]}
            </div>
          </div>
        </header>

        {/* Contenido de la página */}
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
