import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Briefcase, BookOpen, ClipboardList, CheckCircle, FileText, Loader, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Postulacion {
  id: string;
  estado: string;
  fechaPostulacion: string;
  vacante: {
    titulo: string;
    ubicacion: string;
  };
}

interface Inscripcion {
  id: string;
  estado: string;
  curso: {
    nombre: string;
  };
}

interface Intento {
  id: string;
  estado: string;
  puntuacionObtenida?: number;
  evaluacion: {
    titulo: string;
  };
}

export default function CandidatoDashboard() {
  const { user } = useAuth();

  const { data: postulaciones, isLoading: loadingPostulaciones } = useQuery<Postulacion[]>({
    queryKey: ['candidato-postulaciones'],
    queryFn: async () => {
      const { data } = await api.get('/postulaciones/mias');
      return data;
    },
  });

  const { data: inscripciones, isLoading: loadingCursos } = useQuery<Inscripcion[]>({
    queryKey: ['candidato-cursos'],
    queryFn: async () => {
      const { data } = await api.get('/cursos/mis-inscripciones');
      return data;
    },
  });

  const { data: intentos, isLoading: loadingIntentos } = useQuery<Intento[]>({
    queryKey: ['candidato-intentos'],
    queryFn: async () => {
      const { data } = await api.get('/evaluaciones/intentos/mios');
      return data;
    },
  });

  const isLoading = loadingPostulaciones || loadingCursos || loadingIntentos;

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando tu panel de control...</p>
      </div>
    );
  }

  // KPIs
  const totalPostulaciones = postulaciones?.length ?? 0;
  const cursosCompletados = inscripciones?.filter(i => i.estado === 'completado').length ?? 0;
  const examenesAprobados = intentos?.filter(i => i.estado === 'Aprobado').length ?? 0;

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">¡Hola, {user?.nombre}!</h1>
          <p className="page-subtitle">Bienvenido al Portal de Candidatos de Molinos del Higuamo</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-3" style={{ marginBottom: '1.75rem' }}>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#DBEAFE' }}>
            <Briefcase size={22} style={{ color: '#1A6FCC' }} />
          </div>
          <div>
            <div className="kpi-value">{totalPostulaciones}</div>
            <div className="kpi-label">Vacantes Aplicadas</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#DCFCE7' }}>
            <BookOpen size={22} style={{ color: '#22C55E' }} />
          </div>
          <div>
            <div className="kpi-value">{cursosCompletados}</div>
            <div className="kpi-label">Cursos Completados</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#EDE9FE' }}>
            <ClipboardList size={22} style={{ color: '#8B5CF6' }} />
          </div>
          <div>
            <div className="kpi-value">{examenesAprobados}</div>
            <div className="kpi-label">Exámenes Aprobados</div>
          </div>
        </div>
      </div>

      {/* Grid de contenido */}
      <div className="grid-2" style={{ marginBottom: '1.75rem' }}>
        {/* Mis Postulaciones */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Briefcase size={18} style={{ color: 'var(--color-brand-600)' }} />
              Mis Postulaciones Activas
            </h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {totalPostulaciones === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <Briefcase size={24} />
                <p>No te has postulado a ninguna vacante aún.</p>
                <Link to="/vacantes" className="btn btn-primary btn-sm">Buscar Empleo</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {postulaciones?.map(p => {
                  const badgeClass = p.estado === 'aprobado' ? 'badge-success'
                    : p.estado === 'rechazado' ? 'badge-danger'
                    : p.estado === 'examen' || p.estado === 'entrevista' ? 'badge-info'
                    : 'badge-warning';

                  return (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{p.vacante.titulo}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                          Aplicado el {new Date(p.fechaPostulacion).toLocaleDateString()} • {p.vacante.ubicacion}
                        </div>
                      </div>
                      <span className={`badge ${badgeClass}`}>
                        {p.estado}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Mis Capacitaciones Asignadas */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={18} style={{ color: 'var(--color-brand-600)' }} />
              Capacitación e Inducción
            </h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {inscripciones?.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <BookOpen size={24} />
                <p>No tienes cursos de inducción asignados todavía. Se asignan cuando entras en proceso de selección.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {inscripciones?.map(i => (
                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{i.curso.nombre}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        Estado: {i.estado.replace('_', ' ')}
                      </div>
                    </div>
                    <Link to="/candidato/cursos" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      Entrar <ArrowRight size={12} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mis Exámenes e Intentos */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ClipboardList size={18} style={{ color: 'var(--color-brand-600)' }} />
            Mis Exámenes y Resultados
          </h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {intentos?.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <ClipboardList size={24} />
              <p>No tienes evaluaciones realizadas o programadas.</p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Evaluación</th>
                    <th>Calificación</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {intentos?.map(int => (
                    <tr key={int.id}>
                      <td style={{ fontWeight: 600 }}>{int.evaluacion.titulo}</td>
                      <td style={{ fontWeight: 600 }}>{int.puntuacionObtenida !== undefined ? `${int.puntuacionObtenida}%` : 'N/A'}</td>
                      <td>
                        <span className={`badge ${int.estado === 'Aprobado' ? 'badge-success' : int.estado === 'Reprobado' ? 'badge-danger' : 'badge-warning'}`}>
                          {int.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
