import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { BookOpen, FileText, Video, Eye, Loader, CheckCircle, ArrowRight, Play, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

interface Material {
  id: string;
  titulo: string;
  tipoMaterial: 'documento' | 'video' | 'lectura';
  urlMaterial: string;
  contenidoTexto?: string;
  orden: number;
}

interface Curso {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: string;
}

interface ProgresoMaterial {
  materialId: string;
  completado: boolean;
  fechaCompletado: string;
}

interface Inscripcion {
  id: string;
  estado: string;
  porcentajeProgreso: number;
  curso: Curso & {
    materiales: Material[];
  };
  progresos: ProgresoMaterial[];
}

export default function CandidatoCursosPage() {
  const queryClient = useQueryClient();
  const [selectedInscripcion, setSelectedInscripcion] = useState<Inscripcion | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);

  const { data: inscripciones, isLoading } = useQuery<Inscripcion[]>({
    queryKey: ['candidato-inscripciones'],
    queryFn: async () => {
      const { data } = await api.get('/cursos/mis-inscripciones');
      return data;
    },
  });

  const completarMaterialMutation = useMutation({
    mutationFn: async ({ inscripcionId, materialId, completado }: { inscripcionId: string; materialId: string; completado: boolean }) => {
      const { data } = await api.patch(`/cursos/inscripciones/${inscripcionId}/progreso`, {
        materialId,
        completado,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Progreso actualizado');
      queryClient.invalidateQueries({ queryKey: ['candidato-inscripciones'] });
      // Refresh current selected state
      if (selectedInscripcion) {
        api.get('/cursos/mis-inscripciones').then(({ data }) => {
          const updated = data.find((i: Inscripcion) => i.id === selectedInscripcion.id);
          if (updated) setSelectedInscripcion(updated);
        });
      }
    },
    onError: () => toast.error('Error al actualizar progreso'),
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando tus cursos de capacitación...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mis Cursos de Inducción y Capacitación</h1>
          <p className="page-subtitle">Desarrolla tus habilidades y completa tu inducción obligatoria para ingresar a Molinos del Higuamo</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedInscripcion ? '1.1fr 1.3fr' : '1fr', gap: '1.5rem' }}>
        
        {/* Lista de cursos matriculados */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Mis Cursos Asignados</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {inscripciones?.length === 0 ? (
              <div className="empty-state">
                <BookOpen size={32} />
                <p>No tienes cursos de capacitación asignados por el momento.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {inscripciones?.map((ins) => (
                  <div
                    key={ins.id}
                    onClick={() => {
                      setSelectedInscripcion(ins);
                      setSelectedMaterial(null);
                    }}
                    style={{
                      padding: '1.25rem',
                      borderBottom: '1px solid var(--color-border)',
                      cursor: 'pointer',
                      background: selectedInscripcion?.id === ins.id ? 'var(--color-surface-2)' : 'none',
                      transition: 'background var(--transition-fast)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{ins.curso.nombre}</div>
                      <span className={`badge ${ins.estado === 'completado' ? 'badge-success' : 'badge-warning'}`}>
                        {ins.estado.replace('_', ' ')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className="progress-bar" style={{ flex: 1, height: '6px' }}>
                        <div className="progress-fill" style={{ width: `${ins.porcentajeProgreso}%` }} />
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, minWidth: '2.5rem', textAlign: 'right' }}>
                        {ins.porcentajeProgreso}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detalle y visor del curso seleccionado */}
        {selectedInscripcion && (
          <div className="card animate-fadein">
            <div className="card-header" style={{ background: 'var(--color-surface-2)' }}>
              <div>
                <h3 style={{ fontSize: '1rem' }}>{selectedInscripcion.curso.nombre}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: '0.2rem' }}>
                  {selectedInscripcion.curso.materiales.length} Temas • Progreso General: {selectedInscripcion.porcentajeProgreso}%
                </div>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Lista de temas del curso */}
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.5rem' }}>Plan de Estudios</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedInscripcion.curso.materiales.sort((a,b) => a.orden - b.orden).map((mat) => {
                    const completado = selectedInscripcion.progresos.some(p => p.materialId === mat.id && p.completado);
                    return (
                      <div
                        key={mat.id}
                        onClick={() => setSelectedMaterial(mat)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          background: selectedMaterial?.id === mat.id ? '#EFF6FF' : 'var(--color-bg)',
                          cursor: 'pointer',
                          borderColor: selectedMaterial?.id === mat.id ? 'var(--color-brand-400)' : 'var(--color-border)',
                          transition: 'all var(--transition-fast)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                          <span style={{ color: completado ? 'var(--color-success)' : 'var(--color-brand-600)', background: 'white', padding: '0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', flexShrink: 0 }}>
                            {mat.tipoMaterial === 'video' ? <Video size={16} /> : <FileText size={16} />}
                          </span>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                            <div style={{ fontWeight: 600 }}>{mat.titulo}</div>
                            <span className="badge badge-gray" style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', textTransform: 'capitalize' }}>
                              {mat.tipoMaterial}
                            </span>
                          </div>
                        </div>
                        {completado && (
                          <CheckCircle size={18} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Visor de material seleccionado */}
              {selectedMaterial && (
                <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1rem', background: '#F8FAFC' }} className="animate-fadein">
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {selectedMaterial.tipoMaterial === 'video' ? <Play size={16} style={{ color: 'var(--color-brand-600)' }} /> : <FileText size={16} style={{ color: 'var(--color-brand-600)' }} />}
                    Visor de Contenido: {selectedMaterial.titulo}
                  </h4>

                  {selectedMaterial.tipoMaterial === 'lectura' && selectedMaterial.contenidoTexto && (
                    <div style={{ background: 'white', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', fontSize: '0.85rem', maxHeight: '240px', overflowY: 'auto', whiteSpace: 'pre-wrap', marginBottom: '1rem' }}>
                      {selectedMaterial.contenidoTexto}
                    </div>
                  )}

                  {(selectedMaterial.tipoMaterial === 'video' || selectedMaterial.tipoMaterial === 'documento') && (
                    <div style={{ background: 'white', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '120px', gap: '0.5rem', marginBottom: '1rem', textAlign: 'center' }}>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                        Este recurso está alojado externamente en formato {selectedMaterial.tipoMaterial}.
                      </p>
                      <a href={selectedMaterial.urlMaterial} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        Ver Recurso Completo
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  )}

                  {/* Acciones de progreso */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    {selectedInscripcion.progresos.some(p => p.materialId === selectedMaterial.id && p.completado) ? (
                      <button
                        onClick={() => completarMaterialMutation.mutate({
                          inscripcionId: selectedInscripcion.id,
                          materialId: selectedMaterial.id,
                          completado: false,
                        })}
                        disabled={completarMaterialMutation.isPending}
                        className="btn btn-secondary btn-sm"
                      >
                        Marcar como No Completado
                      </button>
                    ) : (
                      <button
                        onClick={() => completarMaterialMutation.mutate({
                          inscripcionId: selectedInscripcion.id,
                          materialId: selectedMaterial.id,
                          completado: true,
                        })}
                        disabled={completarMaterialMutation.isPending}
                        className="btn btn-success btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                      >
                        <CheckCircle size={14} />
                        Marcar como Completado
                      </button>
                    )}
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
