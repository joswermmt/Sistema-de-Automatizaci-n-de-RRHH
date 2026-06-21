import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Plus, Search, Shield, UserCheck, X, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  rol: {
    nombre: string;
  };
  fechaCreacion: string;
}

export default function AdminUsuariosPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [rolNombre, setRolNombre] = useState('Empleado');

  const { data: usuarios, isLoading } = useQuery<Usuario[]>({
    queryKey: ['admin-usuarios', searchTerm],
    queryFn: async () => {
      const { data } = await api.get('/usuarios');
      return data;
    },
  });

  const createUsuarioMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/usuarios', {
        nombre,
        apellido,
        correo,
        password,
        rolNombre,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Usuario registrado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-usuarios'] });
      setShowCreateModal(false);
      // Reset
      setNombre('');
      setApellido('');
      setCorreo('');
      setPassword('');
      setRolNombre('Empleado');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'Error al crear usuario';
      toast.error(msg);
    },
  });

  const filteredUsuarios = usuarios?.filter((u) =>
    `${u.nombre} ${u.apellido} ${u.correo}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="page-subtitle font-medium">Control de cuentas del sistema, administración de roles y seguridad</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          <Plus size={16} />
          Nuevo Usuario
        </button>
      </div>

      {/* Buscador */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body" style={{ padding: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
              <Search size={18} />
            </span>
            <input
              type="text"
              placeholder="Buscar usuarios por nombre, correo..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="empty-state">
              <Loader className="animate-spin" />
              <p>Cargando cuentas...</p>
            </div>
          ) : filteredUsuarios?.length === 0 ? (
            <div className="empty-state">
              <Search size={32} />
              <p>No se encontraron cuentas de usuario que coincidan</p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Correo electrónico</th>
                    <th>Rol asignado</th>
                    <th>Fecha de Registro</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsuarios?.map((u) => {
                    const badgeClass = u.rol.nombre === 'Administrador' ? 'badge-danger'
                      : u.rol.nombre === 'SoporteTecnico' ? 'badge-warning'
                      : u.rol.nombre === 'Empleado' ? 'badge-brand'
                      : 'badge-gray';

                    return (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '0.8rem' }}>
                              {u.nombre[0].toUpperCase()}{u.apellido[0].toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600 }}>{u.nombre} {u.apellido}</span>
                          </div>
                        </td>
                        <td>{u.correo}</td>
                        <td>
                          <span className={`badge ${badgeClass}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Shield size={11} />
                            {u.rol.nombre}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>
                          {new Date(u.fechaCreacion).toLocaleDateString('es-DO')}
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

      {/* MODAL: Crear Usuario */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>Registrar Cuenta</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Nombre</label>
                  <input type="text" className="form-control" value={nombre} onChange={e => setNombre(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Apellido</label>
                  <input type="text" className="form-control" value={apellido} onChange={e => setApellido(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Correo Electrónico</label>
                <input type="email" className="form-control" placeholder="ejemplo@molinos.com" value={correo} onChange={e => setCorreo(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña Temporal</label>
                <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Rol del Usuario</label>
                <select className="form-control" value={rolNombre} onChange={e => setRolNombre(e.target.value)}>
                  <option value="Administrador">Administrador</option>
                  <option value="SoporteTecnico">Soporte Técnico</option>
                  <option value="Empleado">Empleado (Fábrica/Oficina)</option>
                  <option value="Candidato">Candidato Externo</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancelar</button>
              <button
                onClick={() => createUsuarioMutation.mutate()}
                disabled={!nombre || !apellido || !correo || !password || createUsuarioMutation.isPending}
                className="btn btn-primary"
              >
                Crear Usuario
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
