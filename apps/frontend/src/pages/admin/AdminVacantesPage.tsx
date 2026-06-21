import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Plus, Search, Users, Briefcase, ChevronRight, X, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Vacante {
  id: string;
  titulo: string;
  descripcion: string;
  estado: string;
  ubicacion?: string;
  salarioOfrecido?: number;
  fechaPublicacion: string;
  departamento?: { nombre: string };
  _count?: { postulaciones: number };
}

export default function AdminVacantesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedEstado, setSelectedEstado] = useState('');

  const { data: vacantes, isLoading } = useQuery({
    queryKey: ['admin-vacantes', selectedEstado],
    queryFn: async () => {
      const { data } = await api.get('/vacantes', {
        params: selectedEstado ? { estado: selectedEstado } : {},
      });
      return data as Vacante[];
    },
  });

  const { data: departamentos } = useQuery({
    queryKey: ['departamentos'],
    queryFn: async () => {
      const { data } = await api.get('/organizacion/departamentos');
      return data;
    },
  });

  const { data: puestos } = useQuery({
    queryKey: ['puestos'],
    queryFn: async () => {
      const { data } = await api.get('/organizacion/puestos');
      return data;
    },
  });

  const [form, setForm] = useState({
    titulo: '', descripcion: '', departamentoId: '', puestoId: '',
    requisitosAcademicos: '', experienciaRequerida: '',
    habilidadesRequeridas: '', ubicacion: '', salarioOfrecido: '', fechaCierre: '',
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await api.post('/vacantes', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vacantes'] });
      setShowModal(false);
      toast.success('Vacante creada exitosamente');
      setForm({
        titulo: '', descripcion: '', departamentoId: '', puestoId: '',
        requisitosAcademicos: '', experienciaRequerida: '',
        habilidadesRequeridas: '', ubicacion: '', salarioOfrecido: '', fechaCierre: '',
      });
    },
    onError: () => toast.error('Error al crear la vacante'),
  });

  const cambiarEstadoMutation = useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: string }) => {
      await api.patch(`/vacantes/${id}`, { estado });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vacantes'] });
      toast.success('Estado actualizado');
    },
  });

  const filtered = vacantes?.filter(
    (v) =>
      v.titulo.toLowerCase().includes(search.toLowerCase()) ||
      v.departamento?.nombre.toLowerCase().includes(search.toLowerCase()),
  );

  const estadoBadge = (estado: string) => {
    const map: Record<string, string> = {
      abierta: 'badge-success',
      cerrada: 'badge-danger',
      pausada: 'badge-warning',
    };
    return map[estado] ?? 'badge-gray';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...form,
      salarioOfrecido: form.salarioOfrecido ? Number(form.salarioOfrecido) : undefined,
      habilidadesRequeridas: form.habilidadesRequeridas.split(',').map((h) => h.trim()).filter(Boolean),
      fechaCierre: form.fechaCierre || undefined,
    });
  };

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Vacantes</h1>
          <p className="page-subtitle">Administra las oportunidades de empleo publicadas</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
          id="btn-nueva-vacante"
        >
          <Plus size={16} /> Nueva Vacante
        </button>
      </div>

      {/* Filtros */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-body" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              className="form-control"
              placeholder="Buscar por título o departamento..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
              id="vacantes-filter-search"
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value)}
            id="vacantes-filter-estado"
          >
            <option value="">Todos los estados</option>
            <option value="abierta">Abierta</option>
            <option value="cerrada">Cerrada</option>
            <option value="pausada">Pausada</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="card">
        <div className="card-header">
          <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            {filtered?.length ?? 0} vacante(s)
          </span>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Departamento</th>
                <th>Estado</th>
                <th>Postulaciones</th>
                <th>Publicada</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>
                    <div className="spinner" style={{ margin: '0 auto' }} />
                  </td>
                </tr>
              ) : filtered?.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <div className="empty-state-icon">📋</div>
                      <p>No hay vacantes</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered?.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.titulo}</div>
                      {v.ubicacion && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{v.ubicacion}</div>
                      )}
                    </td>
                    <td>{v.departamento?.nombre ?? '—'}</td>
                    <td>
                      <span className={`badge ${estadoBadge(v.estado)}`}>
                        {v.estado}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Users size={13} /> {v._count?.postulaciones ?? 0}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                      {new Date(v.fechaPublicacion).toLocaleDateString('es-DO')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <a href={`/admin/vacantes/${v.id}/postulaciones`} className="btn btn-secondary btn-sm">
                          <Users size={13} /> Ver candidatos
                        </a>
                        <button
                          className="btn btn-sm"
                          style={{ background: v.estado === 'abierta' ? '#FEE2E2' : '#DCFCE7', color: v.estado === 'abierta' ? '#B91C1C' : '#15803D', border: 'none' }}
                          onClick={() => cambiarEstadoMutation.mutate({ id: v.id, estado: v.estado === 'abierta' ? 'cerrada' : 'abierta' })}
                        >
                          {v.estado === 'abierta' ? 'Cerrar' : 'Abrir'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal crear vacante */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3>Nueva Vacante</h3>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                <div className="form-group">
                  <label className="form-label">Título de la vacante *</label>
                  <input className="form-control" required value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Ej: Operador de Molino — Turno Nocturno" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Departamento *</label>
                    <select className="form-control" required value={form.departamentoId} onChange={e => setForm(f => ({ ...f, departamentoId: e.target.value }))}>
                      <option value="">Seleccionar...</option>
                      {(departamentos as Array<{id: string; nombre: string}> ?? []).map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Puesto *</label>
                    <select className="form-control" required value={form.puestoId} onChange={e => setForm(f => ({ ...f, puestoId: e.target.value }))}>
                      <option value="">Seleccionar...</option>
                      {(puestos as Array<{id: string; nombrePuesto: string}> ?? []).map((p) => <option key={p.id} value={p.id}>{p.nombrePuesto}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción *</label>
                  <textarea className="form-control" rows={3} required value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} placeholder="Describe las responsabilidades del puesto..." />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Ubicación</label>
                    <input className="form-control" value={form.ubicacion} onChange={e => setForm(f => ({ ...f, ubicacion: e.target.value }))} placeholder="San Pedro de Macorís" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Salario ofrecido (RD$)</label>
                    <input type="number" className="form-control" value={form.salarioOfrecido} onChange={e => setForm(f => ({ ...f, salarioOfrecido: e.target.value }))} placeholder="35000" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Habilidades requeridas (separadas por comas)</label>
                  <input className="form-control" value={form.habilidadesRequeridas} onChange={e => setForm(f => ({ ...f, habilidadesRequeridas: e.target.value }))} placeholder="Trabajo en equipo, Seguridad industrial, Excel" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Requisitos académicos</label>
                    <input className="form-control" value={form.requisitosAcademicos} onChange={e => setForm(f => ({ ...f, requisitosAcademicos: e.target.value }))} placeholder="Bachiller técnico" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fecha de cierre</label>
                    <input type="date" className="form-control" value={form.fechaCierre} onChange={e => setForm(f => ({ ...f, fechaCierre: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending} id="btn-crear-vacante">
                  {createMutation.isPending ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <><Plus size={15}/> Crear Vacante</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
