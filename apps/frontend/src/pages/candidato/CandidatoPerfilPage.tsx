import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { User, FileText, Upload, Trash, Loader, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Documento {
  id: string;
  nombreArchivo: string;
  tipo: string;
  fechaCarga: string;
}

interface Candidato {
  id: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string;
  cedula?: string;
  estadoPostulacionGeneral: string;
  documentos: Documento[];
}

export default function CandidatoPerfilPage() {
  const queryClient = useQueryClient();
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cedula, setCedula] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docTipo, setDocTipo] = useState('CV');
  const [isUploading, setIsUploading] = useState(false);

  const { data: candidato, isLoading } = useQuery<Candidato>({
    queryKey: ['candidato-perfil'],
    queryFn: async () => {
      const { data } = await api.get('/candidatos/mi-perfil');
      return data;
    },
  });

  useEffect(() => {
    if (candidato) {
      setNombres(candidato.nombres);
      setApellidos(candidato.apellidos);
      setTelefono(candidato.telefono ?? '');
      setCedula(candidato.cedula ?? '');
    }
  }, [candidato]);

  const updatePerfilMutation = useMutation({
    mutationFn: async () => {
      if (!candidato) return;
      const { data } = await api.patch(`/candidatos/${candidato.id}`, {
        nombres,
        apellidos,
        telefono,
        cedula,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Perfil actualizado correctamente');
      queryClient.invalidateQueries({ queryKey: ['candidato-perfil'] });
    },
    onError: () => toast.error('Error al actualizar datos de perfil'),
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !candidato) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('archivo', selectedFile);
    formData.append('tipo', docTipo);

    try {
      await api.post(`/candidatos/${candidato.id}/documentos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Documento subido correctamente');
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['candidato-perfil'] });
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Error al subir documento';
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando tu perfil...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadein" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mi Perfil y Expediente</h1>
          <p className="page-subtitle">Actualiza tus datos personales y gestiona tus documentos adjuntos</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
        {/* Datos Personales */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={18} style={{ color: 'var(--color-brand-600)' }} />
              Datos Personales
            </h3>
          </div>
          <div className="card-body">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Nombres</label>
                <input type="text" className="form-control" value={nombres} onChange={e => setNombres(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Apellidos</label>
                <input type="text" className="form-control" value={apellidos} onChange={e => setApellidos(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Correo Electrónico (No modificable)</label>
              <input type="email" className="form-control" value={candidato?.correo} disabled style={{ background: 'var(--color-surface-2)' }} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Teléfono de contacto</label>
                <input type="text" className="form-control" value={telefono} onChange={e => setTelefono(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Cédula</label>
                <input type="text" className="form-control" value={cedula} onChange={e => setCedula(e.target.value)} />
              </div>
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => updatePerfilMutation.mutate()}
                disabled={updatePerfilMutation.isPending}
                className="btn btn-primary"
              >
                {updatePerfilMutation.isPending ? 'Guardando...' : 'Actualizar Perfil'}
              </button>
            </div>
          </div>
        </div>

        {/* Expediente Digital / Documentos */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Subir Documento */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Upload size={18} style={{ color: 'var(--color-brand-600)' }} />
                Subir Documento (PDF/Imágenes)
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleUpload}>
                <div className="form-group">
                  <label className="form-label">Tipo de Documento</label>
                  <select className="form-control" value={docTipo} onChange={e => setDocTipo(e.target.value)}>
                    <option value="CV">Currículum Vitae (CV)</option>
                    <option value="Cedula">Cédula de Identidad</option>
                    <option value="Certificado">Certificado de Antecedentes</option>
                    <option value="Titulo">Título Universitario / Técnico</option>
                    <option value="ConstanciaLaboral">Constancia de Trabajo Previa</option>
                    <option value="Otro">Otro Documento</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label">Archivo</label>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    className="form-control"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', marginTop: '0.2rem' }}>
                    Máx. 10MB (PDF, PNG, JPG, WEBP)
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={!selectedFile || isUploading}
                  className="btn btn-primary btn-block"
                >
                  {isUploading ? 'Subiendo...' : 'Subir Archivo'}
                </button>
              </form>
            </div>
          </div>

          {/* Lista de Documentos subidos */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={18} style={{ color: 'var(--color-brand-600)' }} />
                Documentos Cargados
              </h3>
            </div>
            <div className="card-body" style={{ padding: '1rem' }}>
              {candidato?.documentos.length === 0 ? (
                <div className="empty-state" style={{ padding: '1rem' }}>
                  <p>No has subido ningún documento</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.50rem' }}>
                  {candidato?.documentos.map((doc) => (
                    <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', padding: '0.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                        <FileText size={16} style={{ color: '#EF4444', flexShrink: 0 }} />
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                          <div style={{ fontWeight: 600 }}>{doc.nombreArchivo}</div>
                          <span className="badge badge-brand" style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem' }}>
                            {doc.tipo}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
