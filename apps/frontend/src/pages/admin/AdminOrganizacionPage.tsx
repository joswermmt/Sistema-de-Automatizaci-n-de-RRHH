import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Plus, Building, UserCheck, X, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface Fabrica {
  id: string;
  nombre: string;
  ubicacion: string;
}

interface Departamento {
  id: string;
  nombre: string;
  codigo: string;
  fabrica: { nombre: string };
}

interface Puesto {
  id: string;
  nombre: string;
  codigo: string;
  departamento: {
    nombre: string;
    fabrica: { nombre: string };
  };
}

export default function AdminOrganizacionPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'fabricas' | 'departamentos' | 'puestos'>('fabricas');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form States - Fabrica
  const [fabNombre, setFabNombre] = useState('');
  const [fabUbicacion, setFabUbicacion] = useState('');

  // Form States - Dept
  const [deptNombre, setDeptNombre] = useState('');
  const [deptCodigo, setDeptCodigo] = useState('');
  const [deptFabId, setDeptFabId] = useState('');

  // Form States - Puesto
  const [puestoNombre, setPuestoNombre] = useState('');
  const [puestoCodigo, setPuestoCodigo] = useState('');
  const [puestoDeptId, setPuestoDeptId] = useState('');

  const { data: fabricas, isLoading: loadingFabricas } = useQuery<Fabrica[]>({
    queryKey: ['admin-fabricas'],
    queryFn: async () => {
      const { data } = await api.get('/organizacion/fabricas');
      return data;
    },
  });

  const { data: departamentos, isLoading: loadingDepts } = useQuery<Departamento[]>({
    queryKey: ['admin-departamentos'],
    queryFn: async () => {
      const { data } = await api.get('/organizacion/departamentos');
      return data;
    },
  });

  const { data: puestos, isLoading: loadingPuestos } = useQuery<Puesto[]>({
    queryKey: ['admin-puestos'],
    queryFn: async () => {
      const { data } = await api.get('/organizacion/puestos');
      return data;
    },
  });

  const createFabricaMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/organizacion/fabricas', { nombre: fabNombre, ubicacion: fabUbicacion });
      return data;
    },
    onSuccess: () => {
      toast.success('Fábrica registrada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-fabricas'] });
      setShowCreateModal(false);
      setFabNombre('');
      setFabUbicacion('');
    },
  });

  const createDeptMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/organizacion/departamentos', {
        nombre: deptNombre,
        codigo: deptCodigo,
        fabricaId: deptFabId,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Departamento registrado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-departamentos'] });
      setShowCreateModal(false);
      setDeptNombre('');
      setDeptCodigo('');
      setDeptFabId('');
    },
  });

  const createPuestoMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/organizacion/puestos', {
        nombre: puestoNombre,
        codigo: puestoCodigo,
        departamentoId: puestoDeptId,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Puesto registrado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-puestos'] });
      setShowCreateModal(false);
      setPuestoNombre('');
      setPuestoCodigo('');
      setPuestoDeptId('');
    },
  });

  const openCreateModal = () => {
    // Set default select option if lists are available
    if (activeTab === 'departamentos' && fabricas && fabricas.length > 0) {
      setDeptFabId(fabricas[0].id);
    }
    if (activeTab === 'puestos' && departamentos && departamentos.length > 0) {
      setPuestoDeptId(departamentos[0].id);
    }
    setShowCreateModal(true);
  };

  const handleSave = () => {
    if (activeTab === 'fabricas') createFabricaMutation.mutate();
    else if (activeTab === 'departamentos') createDeptMutation.mutate();
    else if (activeTab === 'puestos') createPuestoMutation.mutate();
  };

  const isSaving = createFabricaMutation.isPending || createDeptMutation.isPending || createPuestoMutation.isPending;
  const isLoading = loadingFabricas || loadingDepts || loadingPuestos;

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Estructura Organizacional</h1>
          <p className="page-subtitle">Configuración de fábricas, departamentos y puestos de trabajo autorizados</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus size={16} />
          Registrar nuevo
        </button>
      </div>

      {/* Tabs */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body" style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem' }}>
          {[
            { id: 'fabricas', label: 'Fábricas', icon: <Building size={16} /> },
            { id: 'departamentos', label: 'Departamentos', icon: <Building size={16} /> },
            { id: 'puestos', label: 'Puestos de Trabajo', icon: <UserCheck size={16} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`btn btn-sm ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla según el Tab activo */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="empty-state">
              <Loader className="animate-spin" />
              <p>Cargando estructura...</p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              {activeTab === 'fabricas' && (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nombre de la Fábrica</th>
                      <th>Ubicación / Dirección</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fabricas?.map((f) => (
                      <tr key={f.id}>
                        <td style={{ fontWeight: 600 }}>{f.nombre}</td>
                        <td>{f.ubicacion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'departamentos' && (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Nombre del Departamento</th>
                      <th>Fábrica Asociada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {departamentos?.map((d) => (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 600 }}>{d.codigo}</td>
                        <td style={{ fontWeight: 600 }}>{d.nombre}</td>
                        <td>{d.fabrica.nombre}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'puestos' && (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Nombre del Puesto</th>
                      <th>Departamento</th>
                      <th>Fábrica</th>
                    </tr>
                  </thead>
                  <tbody>
                    {puestos?.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 600 }}>{p.codigo}</td>
                        <td style={{ fontWeight: 600 }}>{p.nombre}</td>
                        <td>{p.departamento.nombre}</td>
                        <td>{p.departamento.fabrica.nombre}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Crear Estructura */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>
                {activeTab === 'fabricas' ? 'Registrar Fábrica' : activeTab === 'departamentos' ? 'Registrar Departamento' : 'Registrar Puesto'}
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              
              {activeTab === 'fabricas' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Nombre de Fábrica</label>
                    <input type="text" className="form-control" placeholder="Ej: Molinos San Pedro" value={fabNombre} onChange={e => setFabNombre(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ubicación</label>
                    <input type="text" className="form-control" placeholder="Ej: San Pedro de Macorís, RD" value={fabUbicacion} onChange={e => setFabUbicacion(e.target.value)} />
                  </div>
                </>
              )}

              {activeTab === 'departamentos' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Nombre de Departamento</label>
                    <input type="text" className="form-control" placeholder="Ej: Control de Calidad" value={deptNombre} onChange={e => setDeptNombre(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Código de Departamento</label>
                    <input type="text" className="form-control" placeholder="Ej: QC-01" value={deptCodigo} onChange={e => setDeptCodigo(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fábrica de Origen</label>
                    <select className="form-control" value={deptFabId} onChange={e => setDeptFabId(e.target.value)}>
                      {fabricas?.map(f => (
                        <option key={f.id} value={f.id}>{f.nombre}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeTab === 'puestos' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Nombre del Puesto</label>
                    <input type="text" className="form-control" placeholder="Ej: Operador de Envasadora" value={puestoNombre} onChange={e => setPuestoNombre(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Código del Puesto</label>
                    <input type="text" className="form-control" placeholder="Ej: OP-ENV" value={puestoCodigo} onChange={e => setPuestoCodigo(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Departamento</label>
                    <select className="form-control" value={puestoDeptId} onChange={e => setPuestoDeptId(e.target.value)}>
                      {departamentos?.map(d => (
                        <option key={d.id} value={d.id}>{d.nombre} ({d.fabrica.nombre})</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancelar</button>
              <button onClick={handleSave} disabled={isSaving} className="btn btn-primary">
                {isSaving ? 'Guardando...' : 'Registrar'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
