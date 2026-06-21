import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Bell, Check, CheckSquare, Loader, Mail, Megaphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface Notificacion {
  id: string;
  titulo: string;
  mensaje: string;
  leido: boolean;
  fechaCreacion: string;
}

interface UsuarioListItem {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  rol: { nombre: string };
}

export default function NotificacionesPage() {
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  // Broadcast state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [targetRol, setTargetRol] = useState<'Todos' | 'Candidato' | 'Empleado'>('Todos');

  const { data: notificaciones, isLoading } = useQuery<Notificacion[]>({
    queryKey: ['notificaciones'],
    queryFn: async () => {
      const { data } = await api.get('/notificaciones');
      return data;
    },
  });

  const { data: usuarios } = useQuery<UsuarioListItem[]>({
    queryKey: ['admin-broadcast-users'],
    queryFn: async () => {
      if (!isAdmin) return [];
      const { data } = await api.get('/usuarios');
      return data;
    },
    enabled: isAdmin,
  });

  const marcarLeidaMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/notificaciones/${id}/leido`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notificaciones'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  const marcarTodasLeidasMutation = useMutation({
    mutationFn: async () => {
      await api.patch('/notificaciones/todas/leidas');
    },
    onSuccess: () => {
      toast.success('Todas las notificaciones marcadas como leídas');
      queryClient.invalidateQueries({ queryKey: ['notificaciones'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      // Filtrar usuarios objetivo según rol
      const filtered = usuarios?.filter((u) => {
        if (targetRol === 'Todos') return true;
        return u.rol.nombre === targetRol;
      }) ?? [];
      
      const ids = filtered.map((u) => u.id);

      if (ids.length === 0) {
        throw new Error('No hay usuarios destinatarios en este grupo');
      }

      await api.post('/notificaciones/broadcast', {
        usuarioIds: ids,
        titulo: broadcastTitle,
        mensaje: broadcastMsg,
      });
    },
    onSuccess: () => {
      toast.success('¡Notificación masiva enviada!');
      setBroadcastTitle('');
      setBroadcastMsg('');
    },
    onError: (err: any) => {
      toast.error(err.message ?? 'Error al enviar broadcast');
    },
  });

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle || !broadcastMsg) return;
    broadcastMutation.mutate();
  };

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Centro de Notificaciones</h1>
          <p className="page-subtitle">Alertas de postulaciones, exámenes y capacitaciones</p>
        </div>
        {notificaciones && notificaciones.some((n) => !n.leido) && (
          <button
            onClick={() => marcarTodasLeidasMutation.mutate()}
            disabled={marcarTodasLeidasMutation.isPending}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            <CheckSquare size={14} />
            Marcar todas como leídas
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1.2fr 1fr' : '1fr', gap: '1.5rem' }}>
        
        {/* Lista de Notificaciones in-app */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={18} style={{ color: 'var(--color-brand-600)' }} />
              Notificaciones Recientes
            </h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {isLoading ? (
              <div className="empty-state">
                <Loader className="animate-spin" />
                <p>Cargando notificaciones...</p>
              </div>
            ) : notificaciones?.length === 0 ? (
              <div className="empty-state" style={{ padding: '3rem' }}>
                <Mail size={32} />
                <p>No tienes notificaciones pendientes</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {notificaciones?.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '1.25rem',
                      borderBottom: '1px solid var(--color-border)',
                      background: n.leido ? 'none' : '#F0F7FF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '1rem',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: n.leido ? 600 : 700, fontSize: '0.9rem', color: n.leido ? 'var(--color-text-primary)' : 'var(--color-brand-900)' }}>
                        {n.titulo}
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>
                        {n.mensaje}
                      </p>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                        {new Date(n.fechaCreacion).toLocaleString('es-DO')}
                      </div>
                    </div>
                    {!n.leido && (
                      <button
                        onClick={() => marcarLeidaMutation.mutate(n.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.25rem 0.5rem', borderColor: 'var(--color-brand-200)', background: 'white' }}
                        title="Marcar como leída"
                      >
                        <Check size={14} style={{ color: 'var(--color-brand-600)' }} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Módulo de Broadcast para Admins (CU-13) */}
        {isAdmin && (
          <div className="card animate-fadein">
            <div className="card-header" style={{ background: 'var(--color-surface-2)' }}>
              <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Megaphone size={18} style={{ color: 'var(--color-brand-600)' }} />
                Enviar Notificación Masiva (Broadcast)
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleBroadcast}>
                <div className="form-group">
                  <label className="form-label">Grupo Destinatario</label>
                  <select
                    className="form-control"
                    value={targetRol}
                    onChange={(e) => setTargetRol(e.target.value as any)}
                  >
                    <option value="Todos">Todos los Usuarios</option>
                    <option value="Candidato">Todos los Candidatos</option>
                    <option value="Empleado">Todos los Empleados</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Título de la Notificación</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: Mantenimiento del Sistema o Comunicado Oficial"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Mensaje</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    placeholder="Escriba el comunicado para los usuarios..."
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={!broadcastTitle || !broadcastMsg || broadcastMutation.isPending}
                  className="btn btn-primary btn-block"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <Megaphone size={16} />
                  {broadcastMutation.isPending ? 'Enviando...' : 'Enviar Comunicado'}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
