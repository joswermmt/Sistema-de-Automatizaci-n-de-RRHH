import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Briefcase, MapPin, DollarSign, Calendar, ArrowLeft, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Vacante {
  id: string;
  titulo: string;
  descripcion: string;
  requisitos: string;
  habilidadesRequeridas: string[];
  rangoSalarial?: string;
  ubicacion: string;
  modalidad: string;
  estado: string;
  fechaCreacion: string;
  departamento: {
    nombre: string;
    fabrica: { nombre: string };
  };
}

export default function VacanteDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isCandidato } = useAuth();
  const queryClient = useQueryClient();

  const { data: vacante, isLoading, error } = useQuery<Vacante>({
    queryKey: ['vacante', id],
    queryFn: async () => {
      const { data } = await api.get(`/vacantes/${id}`);
      return data;
    },
    enabled: !!id,
  });

  const { data: postulacionPropia, isLoading: loadingPostulacion } = useQuery({
    queryKey: ['postulacion-propia', id],
    queryFn: async () => {
      if (!user || !isCandidato) return null;
      try {
        const { data } = await api.get(`/vacantes/${id}/postulaciones/mia`);
        // Check if current candidate's ID is in the list
        const myPostulacion = Array.isArray(data) ? data.find((p: any) => p.candidatoId === user?.candidatoId) : data;
        return data;
      } catch (err) {
        return null;
      }
    },
    enabled: !!id && !!user && isCandidato,
  });

  const postularMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/vacantes/${id}/postulaciones`);
      return data;
    },
    onSuccess: () => {
      toast.success('¡Postulación enviada exitosamente!');
      queryClient.invalidateQueries({ queryKey: ['postulacion-propia', id] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'Error al postularse. Intente nuevamente.';
      toast.error(msg);
    },
  });

  const handleAplicar = () => {
    if (!user) {
      toast.error('Inicie sesión como Candidato para poder postularse.');
      navigate(`/login?redirect=/vacantes/${id}`);
      return;
    }

    if (!isCandidato) {
      toast.error('Solo los Candidatos registrados pueden postularse a vacantes.');
      return;
    }

    postularMutation.mutate();
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando detalles de la vacante...</p>
      </div>
    );
  }

  if (error || !vacante) {
    return (
      <div className="alert alert-error" style={{ margin: '2rem auto', maxWidth: '600px' }}>
        <AlertCircle />
        <div>
          <h4>Error al cargar vacante</h4>
          <p>No pudimos encontrar la vacante solicitada o no está disponible en este momento.</p>
          <Link to="/vacantes" className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }}>
            Volver a Vacantes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1rem' }} className="animate-fadein">
      <Link to="/vacantes" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
        <ArrowLeft size={16} />
        Volver a Bolsa de Trabajo
      </Link>

      <div className="card">
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>{vacante.titulo}</h1>
              <p style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                {vacante.departamento.nombre} • {vacante.departamento.fabrica.nombre}
              </p>
            </div>
            <span className="badge badge-brand" style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem' }}>
              {vacante.modalidad}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', padding: '1rem', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-lg)', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <MapPin size={18} style={{ color: 'var(--color-brand-600)' }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Ubicación</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{vacante.ubicacion}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <DollarSign size={18} style={{ color: 'var(--color-brand-600)' }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Rango Salarial</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{vacante.rangoSalarial ?? 'Confidencial'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Calendar size={18} style={{ color: 'var(--color-brand-600)' }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Publicada el</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{new Date(vacante.fechaCreacion).toLocaleDateString('es-DO')}</div>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 700 }}>Descripción del Puesto</h3>
            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--color-text-secondary)' }}>{vacante.descripcion}</p>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 700 }}>Requisitos y Calificaciones</h3>
            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--color-text-secondary)' }}>{vacante.requisitos}</p>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', fontWeight: 700 }}>Habilidades Clave</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {vacante.habilidadesRequeridas.map((habilidad) => (
                <span key={habilidad} className="chip" style={{ background: 'white', fontWeight: 600 }}>
                  {habilidad}
                </span>
              ))}
            </div>
          </div>

          <div className="divider" />

          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem' }}>
            {loadingPostulacion ? (
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Verificando postulaciones...</span>
            ) : postulacionPropia ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-success)', fontWeight: 600 }}>
                <CheckCircle size={18} />
                <span>Ya te postulaste (Estado: {postulacionPropia.estado})</span>
              </div>
            ) : (
              <button
                onClick={handleAplicar}
                disabled={postularMutation.isPending}
                className="btn btn-primary btn-lg"
                style={{ minWidth: '180px' }}
              >
                {postularMutation.isPending ? 'Enviando...' : 'Postularme Ahora'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
