import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { Users, Briefcase, BookOpen, ClipboardList, TrendingUp, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

interface KPIs {
  totalCandidatos: number;
  totalVacantes: number;
  vacanteAbiertas: number;
  totalEmpleados: number;
  inscripcionesActivas: number;
  evaluacionesHoy: number;
}

const COLORS = ['#1A6FCC', '#22C55E', '#F59E0B', '#EF4444'];

export default function AdminDashboard() {
  const { data: kpis, isLoading } = useQuery({
    queryKey: ['kpis'],
    queryFn: async () => {
      const { data } = await api.get('/reportes/dashboard');
      return data as KPIs;
    },
  });

  const { data: repCandidatos } = useQuery({
    queryKey: ['rep-candidatos'],
    queryFn: async () => {
      const { data } = await api.get('/reportes/candidatos');
      return data;
    },
  });

  const { data: repEvaluaciones } = useQuery({
    queryKey: ['rep-evaluaciones'],
    queryFn: async () => {
      const { data } = await api.get('/reportes/evaluaciones');
      return data;
    },
  });

  if (isLoading) {
    return (
      <div>
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="skeleton" style={{ height: 28, width: 200, marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 16, width: 300 }} />
        </div>
        <div className="grid-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Candidatos registrados',
      value: kpis?.totalCandidatos ?? 0,
      icon: <Users size={22} />,
      color: '#1A6FCC',
      bg: '#DBEAFE',
    },
    {
      label: 'Vacantes abiertas',
      value: kpis?.vacanteAbiertas ?? 0,
      icon: <Briefcase size={22} />,
      color: '#22C55E',
      bg: '#DCFCE7',
    },
    {
      label: 'Cursos activos',
      value: kpis?.inscripcionesActivas ?? 0,
      icon: <BookOpen size={22} />,
      color: '#F59E0B',
      bg: '#FEF9C3',
    },
    {
      label: 'Evaluaciones hoy',
      value: kpis?.evaluacionesHoy ?? 0,
      icon: <ClipboardList size={22} />,
      color: '#8B5CF6',
      bg: '#EDE9FE',
    },
  ];

  // Datos de gráfico de candidatos por estado
  const candidatosData = repCandidatos?.resumen?.porEstado
    ? Object.entries(repCandidatos.resumen.porEstado).map(([name, value]) => ({
        name: name === 'disponible' ? 'Disponible'
          : name === 'en_proceso' ? 'En proceso'
          : name === 'contratado' ? 'Contratado'
          : 'Descartado',
        value: value as number,
      }))
    : [];

  // Datos de evaluaciones
  const evalData = repEvaluaciones?.resumen
    ? [
        { name: 'Aprobados', value: repEvaluaciones.resumen.aprobados },
        { name: 'Reprobados', value: repEvaluaciones.resumen.reprobados },
        { name: 'Revisión', value: repEvaluaciones.resumen.requiereRevision },
      ]
    : [];

  return (
    <div className="animate-fadein">
      {/* Encabezado */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Panel de Administración</h1>
          <p className="page-subtitle">
            Resumen ejecutivo del Sistema de RRHH — Molinos del Higuamo
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
          <TrendingUp size={14} />
          Actualizado ahora
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="kpi-card">
            <div className="kpi-icon" style={{ background: kpi.bg }}>
              <span style={{ color: kpi.color }}>{kpi.icon}</span>
            </div>
            <div>
              <div className="kpi-value">{kpi.value.toLocaleString()}</div>
              <div className="kpi-label">{kpi.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid-2" style={{ marginBottom: '1.75rem' }}>
        {/* Candidatos por estado */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Candidatos por estado</h3>
          </div>
          <div className="card-body">
            {candidatosData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={candidatosData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${percent ? (percent * 100).toFixed(0) : '0'}%`}
                    labelLine={false}
                  >
                    {candidatosData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <p>Sin datos de candidatos aún</p>
              </div>
            )}
          </div>
        </div>

        {/* Evaluaciones */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Resultados de evaluaciones</h3>
            {repEvaluaciones?.resumen && (
              <span className="badge badge-info">
                {repEvaluaciones.resumen.tasaAprobacion}% aprobación
              </span>
            )}
          </div>
          <div className="card-body">
            {evalData.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={evalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[6,6,0,0]}>
                    {evalData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={i === 0 ? '#22C55E' : i === 1 ? '#EF4444' : '#F59E0B'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <p>Sin evaluaciones finalizadas aún</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: '0.95rem' }}>Accesos rápidos</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {[
              { label: '+ Nueva Vacante', href: '/admin/vacantes', color: 'btn-primary' },
              { label: '+ Nuevo Curso', href: '/admin/cursos', color: 'btn-secondary' },
              { label: 'Ver Ranking IA', href: '/admin/candidatos', color: 'btn-secondary' },
              { label: 'Ver Reportes', href: '/admin/reportes', color: 'btn-secondary' },
              { label: 'Gestionar Usuarios', href: '/admin/usuarios', color: 'btn-secondary' },
            ].map((a) => (
              <a key={a.label} href={a.href} className={`btn ${a.color} btn-sm`}>
                {a.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
