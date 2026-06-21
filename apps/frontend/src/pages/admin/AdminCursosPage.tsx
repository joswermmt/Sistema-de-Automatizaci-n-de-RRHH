import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Plus, Search, BookOpen, FileText, Video, Eye, X, Loader, PlusCircle, Trash } from 'lucide-react';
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
  estado: string;
  requisitoPuestoIds: string[];
  materiales: Material[];
}

export default function AdminCursosPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCurso, setSelectedCurso] = useState<Curso | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);

  // Form states for creating a course
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipo, setTipo] = useState('Induccion');

  // Form states for material creation
  const [matTitulo, setMatTitulo] = useState('');
  const [matTipo, setMatTipo] = useState<'documento' | 'video' | 'lectura'>('lectura');
  const [matUrl, setMatUrl] = useState('');
  const [matTexto, setMatTexto] = useState('');

  const { data: cursos, isLoading } = useQuery<Curso[]>({
    queryKey: ['admin-cursos', searchTerm],
    queryFn: async () => {
      const { data } = await api.get('/cursos');
      return data;
    },
  });

  const createCursoMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/cursos', { nombre, descripcion, tipo });
      return data;
    },
    onSuccess: () => {
      toast.success('Curso creado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-cursos'] });
      setShowCreateModal(false);
      setNombre('');
      setDescripcion('');
    },
    onError: () => toast.error('Error al crear curso'),
  });

  const addMaterialMutation = useMutation({
    mutationFn: async (cursoId: string) => {
      const { data } = await api.post(`/cursos/${cursoId}/materiales`, {
        titulo: matTitulo,
        tipoMaterial: matTipo,
        urlMaterial: matUrl,
        contenidoTexto: matTexto,
        orden: (selectedCurso?.materiales.length ?? 0) + 1,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Material agregado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-cursos'] });
      setShowMaterialModal(false);
      // Reset form
      setMatTitulo('');
      setMatUrl('');
      setMatTexto('');
      // Refresh selected course
      if (selectedCurso) {
        api.get(`/cursos`).then(({ data }) => {
          const updated = data.find((c: Curso) => c.id === selectedCurso.id);
          if (updated) setSelectedCurso(updated);
        });
      }
    },
    onError: () => toast.error('Error al agregar material'),
  });

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Programas de Capacitación</h1>
          <p className="page-subtitle">Gestión de cursos de inducción, materiales digitales e inscripciones</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          <Plus size={16} />
          Nuevo Curso
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedCurso ? '1.2fr 1fr' : '1fr', gap: '1.5rem' }}>
        
        {/* Lista de cursos */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Cursos del Sistema</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {isLoading ? (
              <div className="empty-state">
                <Loader className="animate-spin" />
                <p>Cargando cursos...</p>
              </div>
            ) : cursos?.length === 0 ? (
              <div className="empty-state">
                <BookOpen size={32} />
                <p>No se han registrado cursos en el sistema</p>
              </div>
            ) : (
              <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Tipo</th>
                      <th>Materiales</th>
                      <th>Estado</th>
                      <th style={{ width: '60px' }}>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cursos?.map((c) => (
                      <tr key={c.id} style={{ background: selectedCurso?.id === c.id ? 'var(--color-surface-2)' : 'none' }}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.nombre}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                            {c.descripcion.substring(0, 60)}...
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-brand">{c.tipo}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          {c.materiales.length} temas
                        </td>
                        <td>
                          <span className={`badge ${c.estado === 'activo' ? 'badge-success' : 'badge-danger'}`}>
                            {c.estado}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => setSelectedCurso(c)}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.25rem 0.5rem' }}
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Detalle del curso */}
        {selectedCurso && (
          <div className="card animate-fadein">
            <div className="card-header" style={{ background: 'var(--color-surface-2)' }}>
              <div>
                <h3 style={{ fontSize: '1rem' }}>{selectedCurso.nombre}</h3>
                <span className="badge badge-brand" style={{ marginTop: '0.25rem' }}>{selectedCurso.tipo}</span>
              </div>
              <button onClick={() => setSelectedCurso(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.4rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="card-body">
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
                {selectedCurso.descripcion}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Contenido de Aprendizaje</h4>
                <button onClick={() => setShowMaterialModal(true)} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', borderColor: 'var(--color-brand-300)', color: 'var(--color-brand-600)' }}>
                  <PlusCircle size={14} />
                  Añadir Material
                </button>
              </div>

              {selectedCurso.materiales.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                  <BookOpen size={24} />
                  <p>Este curso no tiene contenidos asignados aún</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedCurso.materiales.sort((a,b) => a.orden - b.orden).map((mat) => (
                    <div key={mat.id} style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', gap: '0.75rem', padding: '0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                      <span style={{ color: 'var(--color-brand-600)', background: 'white', padding: '0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                        {mat.tipoMaterial === 'video' ? <Video size={16} /> : <FileText size={16} />}
                      </span>
                      <div style={{ flex: 1, fontSize: '0.85rem' }}>
                        <div style={{ fontWeight: 600 }}>{mat.titulo}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>
                          Tipo: {mat.tipoMaterial}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* MODAL: Crear Curso */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>Crear Nuevo Curso</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Nombre del Curso</label>
                <input type="text" className="form-control" placeholder="Ej: Inducción de Seguridad Industrial" value={nombre} onChange={e => setNombre(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea className="form-control" rows={3} placeholder="Detalles de lo que el estudiante aprenderá..." value={descripcion} onChange={e => setDescripcion(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Categoría / Tipo</label>
                <select className="form-control" value={tipo} onChange={e => setTipo(e.target.value)}>
                  <option value="Induccion">Inducción General</option>
                  <option value="CapacitacionTecnica">Capacitación Técnica</option>
                  <option value="CapacitacionSeguridad">Capacitación en Seguridad</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancelar</button>
              <button onClick={() => createCursoMutation.mutate()} disabled={!nombre || createCursoMutation.isPending} className="btn btn-primary">
                Guardar Curso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Agregar Material */}
      {showMaterialModal && selectedCurso && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Agregar Material a: {selectedCurso.nombre}</h3>
              <button onClick={() => setShowMaterialModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Título del Tema</label>
                <input type="text" className="form-control" placeholder="Ej: Módulo 1: Introducción a Molinos" value={matTitulo} onChange={e => setMatTitulo(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Tipo de Contenido</label>
                <select className="form-control" value={matTipo} onChange={e => setMatTipo(e.target.value as any)}>
                  <option value="lectura">Lectura Directa (Texto)</option>
                  <option value="video">Vídeo (Enlace o HTML5)</option>
                  <option value="documento">Documento PDF (Enlace)</option>
                </select>
              </div>
              {matTipo === 'lectura' ? (
                <div className="form-group">
                  <label className="form-label">Contenido en Texto</label>
                  <textarea className="form-control" rows={6} placeholder="Escriba la lectura del tema aquí..." value={matTexto} onChange={e => setMatTexto(e.target.value)} />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Enlace URL del Recurso</label>
                  <input type="text" className="form-control" placeholder="https://ejemplo.com/material" value={matUrl} onChange={e => setMatUrl(e.target.value)} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowMaterialModal(false)} className="btn btn-secondary">Cancelar</button>
              <button onClick={() => addMaterialMutation.mutate(selectedCurso.id)} disabled={!matTitulo || addMaterialMutation.isPending} className="btn btn-primary">
                Agregar Material
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
