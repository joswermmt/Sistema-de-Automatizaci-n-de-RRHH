import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { Briefcase, MapPin, DollarSign, Calendar, Search, ChevronRight, Loader } from 'lucide-react';

interface Vacante {
  id: string;
  titulo: string;
  descripcion: string;
  ubicacion?: string;
  salarioOfrecido?: number;
  fechaPublicacion: string;
  fechaCierre?: string;
  habilidadesRequeridas: string[];
  departamento?: { nombre: string; fabrica?: { nombre: string } };
  puesto?: { nombrePuesto: string };
  _count?: { postulaciones: number };
}

export default function VacantesPublicasPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['vacantes-publicas', search],
    queryFn: async () => {
      const { data } = await api.get('/vacantes/publicas', {
        params: search ? { search } : undefined,
      });
      return data as Vacante[];
    },
  });

  const formatSalario = (s?: number) =>
    s ? `RD$ ${s.toLocaleString('es-DO')}` : 'A convenir';

  const formatFecha = (d: string) =>
    new Date(d).toLocaleDateString('es-DO', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }}>
      {/* Hero */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--color-brand-950) 0%, var(--color-brand-700) 100%)',
          padding: '4rem 1.5rem',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 700, margin: '0 auto' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🌾</div>
          <h1 style={{ color: 'white', fontSize: '2rem', marginBottom: '0.75rem' }}>
            Oportunidades de Empleo
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '1.05rem', marginBottom: '2rem' }}>
            Molinos del Higuamo — Únete a nuestro equipo de profesionales
          </p>

          {/* Buscador */}
          <div style={{ display: 'flex', maxWidth: 500, margin: '0 auto', gap: '0.5rem' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute', left: '0.875rem', top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--color-text-muted)',
                }}
              />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar vacantes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.5rem', background: 'rgba(255,255,255,0.95)' }}
                id="vacantes-search"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <div
        style={{
          background: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          padding: '0.75rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          {isLoading ? 'Cargando...' : `${data?.length ?? 0} vacante${data?.length !== 1 ? 's' : ''} disponible${data?.length !== 1 ? 's' : ''}`}
        </span>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/login" className="btn btn-secondary btn-sm">Iniciar sesión</Link>
          <Link to="/registro" className="btn btn-primary btn-sm">Registrarse</Link>
        </div>
      </div>

      {/* Lista de vacantes */}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem 1.5rem' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader size={32} className="animate-spin" color="var(--color-brand-600)" />
          </div>
        ) : data?.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <h3>No hay vacantes disponibles</h3>
            <p>No se encontraron vacantes abiertas en este momento. Vuelva pronto.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {data?.map((v) => (
              <div
                key={v.id}
                className="card"
                style={{
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onClick={() => navigate(`/vacantes/${v.id}`)}
              >
                <div className="card-body">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-brand-600)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {v.departamento?.nombre}
                        </span>
                        <span className="badge badge-success">Abierta</span>
                      </div>
                      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{v.titulo}</h2>
                      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                        {v.descripcion.length > 160 ? v.descripcion.slice(0, 160) + '...' : v.descripcion}
                      </p>

                      {/* Habilidades */}
                      {v.habilidadesRequeridas.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginBottom: '0.75rem' }}>
                          {v.habilidadesRequeridas.slice(0, 4).map((h) => (
                            <span key={h} className="chip">{h}</span>
                          ))}
                          {v.habilidadesRequeridas.length > 4 && (
                            <span className="chip">+{v.habilidadesRequeridas.length - 4}</span>
                          )}
                        </div>
                      )}

                      {/* Meta */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                        {v.ubicacion && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <MapPin size={13} /> {v.ubicacion}
                          </span>
                        )}
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <DollarSign size={13} /> {formatSalario(v.salarioOfrecido)}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Calendar size={13} /> Publicado el {formatFecha(v.fechaPublicacion)}
                        </span>
                      </div>
                    </div>

                    <ChevronRight size={20} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
