import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { ArrowLeft, Loader, Search, Sparkles, AlertCircle, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

interface Postulacion {
  id: string;
  estado: string;
  fechaPostulacion: string;
  candidato: {
    id: string;
    nombres: string;
    apellidos: string;
    correo: string;
    analisisIA?: {
      puntuacionCompatibilidad?: number;
      recomendacion?: string;
    };
  };
}

interface Vacante {
  id: string;
  titulo: string;
  departamento: {
    nombre: string;
  };
}

export default function AdminPostulacionesPage() {
  const { vacanteId } = useParams<{ vacanteId: string }>();
  const queryClient = useQueryClient();

  const { data: vacante, isLoading: loadingVacante } = useQuery<Vacante>({
    queryKey: ['admin-vacante-detalle', vacanteId],
    queryFn: async () => {
      const { data } = await api.get(`/vacantes/${vacanteId}`);
      return data;
    },
    enabled: !!vacanteId,
  });

  const { data: postulaciones, isLoading: loadingPostulaciones } = useQuery<Postulacion[]>({
    queryKey: ['admin-postulaciones', vacanteId],
    queryFn: async () => {
      const { data } = await api.get(`/postulaciones/vacante/${vacanteId}`);
      return data;
    },
    enabled: !!vacanteId,
  });

  const updateEstadoMutation = useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: string }) => {
      const { data } = await api.patch(`/postulaciones/${id}/estado`, { estado });
      return data;
    },
    onSuccess: () => {
      toast.success('Estado de postulación actualizado');
      queryClient.invalidateQueries({ queryKey: ['admin-postulaciones', vacanteId] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'Error al actualizar el estado';
      toast.error(msg);
    },
  });

  if (loadingVacante || loadingPostulaciones) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando postulaciones...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadein">
      <Link to="/admin/vacantes" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
        <ArrowLeft size={16} />
        Volver a Vacantes
      </Link>

      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title" style={{ fontSize: '1.5rem' }}>
            Postulantes para: {vacante?.titulo}
          </h1>
          <p className="page-subtitle">
            Departamento: {vacante?.departamento.nombre} • Gestión de flujo de candidatos
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: '0.95rem' }}>Lista de Postulaciones</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {postulaciones?.length === 0 ? (
            <div className="empty-state">
              <Search size={32} />
              <p>Ningún candidato se ha postulado a esta vacante todavía.</p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Nombre Candidato</th>
                    <th>Compatibilidad IA</th>
                    <th>Fecha Aplicación</th>
                    <th>Estado Actual</th>
                    <th>Cambiar Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {postulaciones?.map((p) => {
                    const ia = p.candidato.analisisIA;
                    const score = ia?.puntuacionCompatibilidad;
                    const badgeClass = p.estado === 'aprobado' ? 'badge-success'
                      : p.estado === 'rechazado' ? 'badge-danger'
                      : p.estado === 'examen' || p.estado === 'entrevista' ? 'badge-info'
                      : 'badge-warning';

                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600 }}>{p.candidato.nombres} {p.candidato.apellidos}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{p.candidato.correo}</span>
                          </div>
                        </td>
                        <td>
                          {score !== undefined ? (
                            <span className={`badge ${score >= 75 ? 'badge-success' : score >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Sparkles size={11} />
                              {score}%
                            </span>
                          ) : (
                            <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>Sin analizar</span>
                          )}
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>
                          {new Date(p.fechaPostulacion).toLocaleDateString('es-DO')}
                        </td>
                        <td>
                          <span className={`badge ${badgeClass}`} style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                            {p.estado}
                          </span>
                        </td>
                        <td>
                          <select
                            className="form-control"
                            style={{ width: '160px', padding: '0.35rem 0.5rem', fontSize: '0.85rem' }}
                            value={p.estado}
                            disabled={updateEstadoMutation.isPending}
                            onChange={(e) => updateEstadoMutation.mutate({ id: p.id, estado: e.target.value })}
                          >
                            <option value="recibido">Recibido</option>
                            <option value="en_revision">En Revisión</option>
                            <option value="entrevista">Entrevista</option>
                            <option value="examen">Fase Examen</option>
                            <option value="aprobado">Aprobado</option>
                            <option value="rechazado">Rechazado</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
