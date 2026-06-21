import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Search, Filter, Eye, Loader, Award, Check, X, AlertCircle, FileText, Sparkles, Building, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

interface Candidato {
  id: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string;
  cedula?: string;
  estadoPostulacionGeneral: string;
  fechaRegistro: string;
  documentos: Documento[];
  postulaciones: Postulacion[];
  analisisIA?: AnalisisIA;
}

interface Documento {
  id: string;
  nombreArchivo: string;
  tipo: string;
  tipoDocumento?: string;
  urlArchivo?: string;
  fechaCarga: string;
  fechaSubida?: string;
}

interface Postulacion {
  id: string;
  estado: string;
  vacante: {
    id: string;
    titulo: string;
  };
}

interface AnalisisIA {
  id: string;
  puntuacionCompatibilidad?: number;
  recomendacion?: 'Continuar' | 'NoContinuar' | 'RevisarManual';
  observaciones?: string;
  habilidades: string[];
  experiencia?: string;
  formacion?: string;
  estadoJob: string;
  jobId?: string;
}

export default function AdminCandidatosPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedCandidato, setSelectedCandidato] = useState<Candidato | null>(null);
  const [isAnalizando, setIsAnalizando] = useState<string | null>(null);

  const { data: candidatos, isLoading } = useQuery<Candidato[]>({
    queryKey: ['admin-candidatos', searchTerm, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('estado', statusFilter);
      const { data } = await api.get(`/candidatos?${params.toString()}`);
      return data;
    },
  });

  const updateEstadoMutation = useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: string }) => {
      const { data } = await api.patch(`/candidatos/${id}/estado`, { estado });
      return data;
    },
    onSuccess: () => {
      toast.success('Estado actualizado correctamente');
      queryClient.invalidateQueries({ queryKey: ['admin-candidatos'] });
      if (selectedCandidato) {
        // Refrescar detalle del seleccionado
        const updated = candidatos?.find(c => c.id === selectedCandidato.id);
        if (updated) setSelectedCandidato({ ...updated, estadoPostulacionGeneral: selectedCandidato.estadoPostulacionGeneral });
      }
    },
    onError: () => toast.error('Error al actualizar estado'),
  });

  const analizarMutation = useMutation({
    mutationFn: async ({ candidatoId, documentoId }: { candidatoId: string; documentoId: string }) => {
      const { data } = await api.post(`/candidatos/${candidatoId}/documentos/${documentoId}/analizar`);
      return data;
    },
    onSuccess: (data) => {
      toast.success('Análisis de IA iniciado correctamente');
      setIsAnalizando(selectedCandidato?.id ?? null);
      pollAnalisisStatus(data.analisisId);
    },
    onError: () => toast.error('Error al iniciar el análisis de IA'),
  });

  const pollAnalisisStatus = (analisisId: string) => {
    const interval = setInterval(async () => {
      try {
        const { data } = await api.get(`/analisis/${analisisId}/estado`);
        if (data.estadoJob === 'done') {
          clearInterval(interval);
          setIsAnalizando(null);
          toast.success('¡Análisis de IA completado!');
          queryClient.invalidateQueries({ queryKey: ['admin-candidatos'] });
          // Refrescar el candidato seleccionado
          if (selectedCandidato) {
            const { data: updatedCand } = await api.get(`/candidatos/${selectedCandidato.id}`);
            setSelectedCandidato(updatedCand);
          }
        } else if (data.estadoJob === 'failed') {
          clearInterval(interval);
          setIsAnalizando(null);
          toast.error('El análisis de IA ha fallado');
        }
      } catch (err) {
        clearInterval(interval);
        setIsAnalizando(null);
      }
    }, 3000);
  };

  const decisionMutation = useMutation({
    mutationFn: async ({ analisisId, decision }: { analisisId: string; decision: 'aprobado' | 'rechazado' }) => {
      const { data } = await api.patch(`/ia-analisis/${analisisId}/decision`, { decision });
      return data;
    },
    onSuccess: () => {
      toast.success('Decisión de IA guardada');
      queryClient.invalidateQueries({ queryKey: ['admin-candidatos'] });
      if (selectedCandidato) {
        // Recargar seleccionado
        api.get(`/candidatos/${selectedCandidato.id}`).then(({ data }) => setSelectedCandidato(data));
      }
    },
    onError: () => toast.error('Error al guardar decisión'),
  });

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Candidatos</h1>
          <p className="page-subtitle">Listado de candidatos registrados, postulaciones y análisis de compatibilidad por IA</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
              <Search size={18} />
            </span>
            <input
              type="text"
              placeholder="Buscar por nombre, correo, cédula..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div style={{ width: '200px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} style={{ color: 'var(--color-text-secondary)' }} />
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="disponible">Disponible</option>
              <option value="en_proceso">En proceso</option>
              <option value="contratado">Contratado</option>
              <option value="descartado">Descartado</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contenido Principal Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedCandidato ? '1fr 1fr' : '1fr', gap: '1.5rem' }}>
        
        {/* Tabla de Candidatos */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Candidatos Registrados</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {isLoading ? (
              <div className="empty-state">
                <Loader className="animate-spin" />
                <p>Cargando lista de candidatos...</p>
              </div>
            ) : candidatos?.length === 0 ? (
              <div className="empty-state">
                <Search size={32} />
                <p>No se encontraron candidatos que coincidan con la búsqueda</p>
              </div>
            ) : (
              <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nombre completo</th>
                      <th>Estado</th>
                      <th>Análisis IA</th>
                      <th>Registro</th>
                      <th style={{ width: '60px' }}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidatos?.map((c) => {
                      const score = c.analisisIA?.puntuacionCompatibilidad;
                      const badgeClass = c.estadoPostulacionGeneral === 'contratado' ? 'badge-success'
                        : c.estadoPostulacionGeneral === 'en_proceso' ? 'badge-warning'
                        : c.estadoPostulacionGeneral === 'descartado' ? 'badge-danger'
                        : 'badge-gray';

                      return (
                        <tr key={c.id} style={{ background: selectedCandidato?.id === c.id ? 'var(--color-surface-2)' : 'none' }}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{c.nombres} {c.apellidos}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{c.correo}</div>
                          </td>
                          <td>
                            <span className={`badge ${badgeClass}`}>
                              {c.estadoPostulacionGeneral}
                            </span>
                          </td>
                          <td>
                            {score !== undefined ? (
                              <span className={`badge ${score >= 75 ? 'badge-success' : score >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Sparkles size={11} />
                                {score}% Match
                              </span>
                            ) : (
                              <span className="badge badge-gray" style={{ fontSize: '0.65rem' }}>Sin analizar</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8rem' }}>
                            {new Date(c.fechaRegistro).toLocaleDateString('es-DO')}
                          </td>
                          <td>
                            <button
                              onClick={() => setSelectedCandidato(c)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.25rem 0.5rem' }}
                            >
                              <Eye size={14} />
                            </button>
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

        {/* Detalle del Candidato Seleccionado */}
        {selectedCandidato && (
          <div className="card animate-fadein">
            <div className="card-header" style={{ background: 'var(--color-surface-2)' }}>
              <div>
                <h3 style={{ fontSize: '1rem' }}>{selectedCandidato.nombres} {selectedCandidato.apellidos}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '0.1rem' }}>
                  Detalles y Expediente Digital
                </p>
              </div>
              <button onClick={() => setSelectedCandidato(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="card-body">
              {/* Información Personal */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
                <div>
                  <div style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>Cédula</div>
                  <div style={{ fontWeight: 600 }}>{selectedCandidato.cedula ?? 'No especificada'}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>Teléfono</div>
                  <div style={{ fontWeight: 600 }}>{selectedCandidato.telefono ?? 'No especificado'}</div>
                </div>
              </div>

              {/* Acciones de Estado */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
                  CAMBIAR ESTADO GENERAL
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {['disponible', 'en_proceso', 'contratado', 'descartado'].map((est) => (
                    <button
                      key={est}
                      onClick={() => updateEstadoMutation.mutate({ id: selectedCandidato.id, estado: est })}
                      disabled={updateEstadoMutation.isPending}
                      className={`btn btn-sm ${selectedCandidato.estadoPostulacionGeneral === est ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {est.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divider" />

              {/* Documentos y CV */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={16} style={{ color: 'var(--color-brand-600)' }} />
                  Currículum Vitae y Documentos
                </h4>
                {selectedCandidato.documentos.length === 0 ? (
                  <div className="alert alert-warning" style={{ fontSize: '0.8rem', padding: '0.5rem 0.75rem', margin: 0 }}>
                    El candidato aún no ha subido ningún documento.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {selectedCandidato.documentos.map((doc) => {
                      const isPdf = doc.nombreArchivo.toLowerCase().endsWith('.pdf');
                      return (
                        <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.8rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                            <FileText size={18} style={{ color: isPdf ? '#EF4444' : '#3B82F6', flexShrink: 0 }} />
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                              <a href={`${api.defaults.baseURL}/documentos/download/${doc.id}`} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                                {doc.nombreArchivo}
                              </a>
                              <div style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)' }}>
                                Subido el {new Date(doc.fechaCarga || doc.fechaSubida || '').toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          {(doc.tipo === 'CV' || doc.tipoDocumento === 'curriculum') && (
                            <button
                              onClick={() => analizarMutation.mutate({ candidatoId: selectedCandidato.id, documentoId: doc.id })}
                              disabled={analizarMutation.isPending || isAnalizando !== null}
                              className="btn btn-secondary btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: '#EEF2FF', color: '#4F46E5', borderColor: '#C7D2FE' }}
                            >
                              {isAnalizando === selectedCandidato.id ? (
                                <Loader className="animate-spin" size={12} />
                              ) : (
                                <Sparkles size={12} />
                              )}
                              Analizar CV
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Resultado del Análisis de IA */}
              {selectedCandidato.analisisIA && (
                <div style={{ background: '#F8FAFC', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1rem', marginTop: '1rem' }} className="animate-fadein">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.85rem', color: 'var(--color-brand-800)' }}>
                      <Sparkles size={16} style={{ color: '#4F46E5' }} />
                      COMPATIBILIDAD CON IA
                    </div>
                    {selectedCandidato.analisisIA.puntuacionCompatibilidad !== undefined && (
                      <span className={`badge ${selectedCandidato.analisisIA.puntuacionCompatibilidad >= 75 ? 'badge-success' : selectedCandidato.analisisIA.puntuacionCompatibilidad >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem' }}>
                        {selectedCandidato.analisisIA.puntuacionCompatibilidad}% Match
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                    <div>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>Recomendación:</span>
                      <span className={`badge ${selectedCandidato.analisisIA.recomendacion === 'Continuar' ? 'badge-success' : selectedCandidato.analisisIA.recomendacion === 'NoContinuar' ? 'badge-danger' : 'badge-warning'}`} style={{ marginLeft: '0.5rem' }}>
                        {selectedCandidato.analisisIA.recomendacion}
                      </span>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '0.2rem' }}>Experiencia Analizada:</div>
                    <p style={{ fontStyle: 'italic', background: 'white', padding: '0.4rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                      {selectedCandidato.analisisIA.experiencia ?? 'No descrita'}
                    </p>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '0.2rem' }}>Habilidades Clave (Extraídas):</div>
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {selectedCandidato.analisisIA.habilidades.map((h) => (
                        <span key={h} className="chip" style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', background: 'white' }}>
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedCandidato.analisisIA.observaciones && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Observaciones IA:</div>
                      <p>{selectedCandidato.analisisIA.observaciones}</p>
                    </div>
                  )}

                  {/* Aprobación/Rechazo de recomendación */}
                  <div className="divider" style={{ margin: '0.75rem 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button
                      onClick={() => decisionMutation.mutate({ analisisId: selectedCandidato.analisisIA!.id, decision: 'aprobado' })}
                      className="btn btn-success btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                    >
                      <Check size={12} />
                      Aprobar
                    </button>
                    <button
                      onClick={() => decisionMutation.mutate({ analisisId: selectedCandidato.analisisIA!.id, decision: 'rechazado' })}
                      className="btn btn-danger btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                    >
                      <X size={12} />
                      Rechazar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
