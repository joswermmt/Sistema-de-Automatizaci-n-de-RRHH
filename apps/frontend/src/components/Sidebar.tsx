import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Users, Briefcase, BookOpen, ClipboardList, BarChart2,
  LogOut, Settings, Bell, Home, Brain, Building, Shield,
  UserCheck, ChevronRight,
} from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <Home size={16} /> },
  { to: '/admin/candidatos', label: 'Candidatos', icon: <Users size={16} /> },
  { to: '/admin/vacantes', label: 'Vacantes', icon: <Briefcase size={16} /> },
  { to: '/admin/cursos', label: 'Cursos', icon: <BookOpen size={16} /> },
  { to: '/admin/evaluaciones', label: 'Evaluaciones', icon: <ClipboardList size={16} /> },
  { to: '/admin/reportes', label: 'Reportes', icon: <BarChart2 size={16} /> },
  { to: '/admin/usuarios', label: 'Usuarios', icon: <Settings size={16} /> },
  { to: '/admin/organizacion', label: 'Organización', icon: <Building size={16} /> },
];

const candidatoNav: NavItem[] = [
  { to: '/candidato/dashboard', label: 'Mi Panel', icon: <Home size={16} /> },
  { to: '/candidato/perfil', label: 'Mi Perfil', icon: <UserCheck size={16} /> },
  { to: '/vacantes', label: 'Vacantes', icon: <Briefcase size={16} /> },
  { to: '/candidato/cursos', label: 'Mis Cursos', icon: <BookOpen size={16} /> },
  { to: '/candidato/evaluaciones', label: 'Evaluaciones', icon: <ClipogramList size={16} /> },
];

const empleadoNav: NavItem[] = [
  { to: '/empleado/dashboard', label: 'Mi Panel', icon: <Home size={16} /> },
  { to: '/empleado/cursos', label: 'Mis Cursos', icon: <BookOpen size={16} /> },
  { to: '/empleado/evaluaciones', label: 'Evaluaciones', icon: <ClipboardList size={16} /> },
];

const soporteNav: NavItem[] = [
  { to: '/soporte/dashboard', label: 'Monitor', icon: <Shield size={16} /> },
  { to: '/soporte/audit-logs', label: 'Audit Logs', icon: <ClipboardList size={16} /> },
];

// Fix typo
function ClipogramList(props: { size: number }) {
  return <ClipboardList {...props} />;
}

export function Sidebar() {
  const { user, logout, isAdmin, isSoporte, isEmpleado, isCandidato } = useAuth();
  const navigate = useNavigate();

  const navItems = isAdmin
    ? adminNav
    : isCandidato
    ? candidatoNav
    : isEmpleado
    ? empleadoNav
    : soporteNav;

  const rolLabel = isAdmin
    ? 'Administrador'
    : isCandidato
    ? 'Candidato'
    : isEmpleado
    ? 'Empleado'
    : 'Soporte Técnico';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user
    ? `${user.nombre[0]}${user.apellido[0]}`.toUpperCase()
    : '?';

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🌾</div>
        <div className="sidebar-logo-text">
          <div className="sidebar-logo-title">Molinos del Higuamo</div>
          <div className="sidebar-logo-subtitle">Sistema de RRHH</div>
        </div>
      </div>

      {/* Perfil del usuario */}
      <div
        style={{
          padding: '1rem',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: '0.85rem',
              color: 'white',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user?.nombre} {user?.apellido}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.55)' }}>
            {rolLabel}
          </div>
        </div>
      </div>

      {/* Navegación */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menú principal</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar-link${isActive ? ' active' : ''}`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}

        <div className="sidebar-section-label" style={{ marginTop: '1rem' }}>
          Sistema
        </div>
        <NavLink
          to="/notificaciones"
          className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        >
          <Bell size={16} />
          <span>Notificaciones</span>
        </NavLink>
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <button
          onClick={handleLogout}
          className="sidebar-link"
          style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <LogOut size={16} />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
