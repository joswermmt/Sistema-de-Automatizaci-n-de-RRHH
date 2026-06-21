import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Plus, Search, ClipboardList, CheckCircle, HelpCircle, X, Loader, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Opcion {
  id: string;
  texto: string;
  esCorrecta: boolean;
}

interface Pregunta {
  id: string;
  texto: string;
  tipoPregunta: string;
  opciones: Opcion[];
}

interface Evaluacion {
  id: string;
  titulo: string;
  descripcion: string;
  puntuacionMinimaAprobacion: number;
  limiteTiempoMinutos: number;
  preguntas: Pregunta[];
}

export default function AdminEvaluacionesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEval, setSelectedEval] = useState<Evaluacion | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);

  // Form states for creating an evaluation
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [puntuacionMinima, setPuntuacionMinima] = useState(70);
  const [limiteTiempo, setLimiteTiempo] = useState(30);

  // Form states for adding a question
  const [pregTexto, setPregTexto] = useState('');
  const [opcionesText, setOpcionesText] = useState(['', '', '', '']);
  const [correctOptionIdx, setCorrectOptionIdx] = useState(0);

  const { data: evaluaciones, isLoading } = useQuery<Evaluacion[]>({
    queryKey: ['admin-evaluaciones', searchTerm],
    queryFn: async () => {
      const { data } = await api.get('/evaluaciones');
      return data;
    },
  });

  const createEvalMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/evaluaciones', {
        titulo,
        descripcion,
        puntuacionMinimaAprobacion: Number(puntuacionMinima),
        limiteTiempoMinutos: Number(limiteTiempo),
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Evaluación creada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['admin-evaluaciones'] });
      setShowCreateModal(false);
      setTitulo('');
      setDescripcion('');
    },
    onError: () => toast.error('Error al crear evaluación'),
  });

  const addQuestionMutation = useMutation({
    mutationFn: async (evalId: string) => {
      const formattedOpciones = opcionesText
        .filter((txt) => txt.trim() !== '')
        .map((txt, idx) => ({
          texto: txt,
          esCorrecta: idx === correctOptionIdx,
        }));

      const { data } = await api.post(`/evaluaciones/${evalId}/preguntas`, {
        texto: pregTexto,
        tipoPregunta: 'seleccion_unica',
        opciones: formattedOpciones,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Pregunta agregada al examen');
      queryClient.invalidateQueries({ queryKey: ['admin-evaluaciones'] });
      setShowQuestionModal(false);
      // Reset
      setPregTexto('');
      setOpcionesText(['', '', '', '']);
      setCorrectOptionIdx(0);
      // Refresh selected
      if (selectedEval) {
        api.get(`/evaluaciones`).then(({ data }) => {
          const updated = data.find((e: Evaluacion) => e.id === selectedEval.id);
          if (updated) setSelectedEval(updated);
        });
      }
    },
    onError: () => toast.error('Error al agregar pregunta'),
  });

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Evaluaciones</h1>
          <p className="page-subtitle font-medium">Bancos de preguntas, exámenes de selección y pruebas de capacitación</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          <Plus size={16} />
          Nueva Evaluación
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedEval ? '1.2fr 1fr' : '1fr', gap: '1.5rem' }}>
        
        {/* Lista de Evaluaciones */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Evaluaciones del Sistema</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {isLoading ? (
              <div className="empty-state">
                <Loader className="animate-spin" />
                <p>Cargando evaluaciones...</p>
              </div>
            ) : evaluaciones?.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={32} />
                <p>No hay evaluaciones creadas aún</p>
              </div>
            ) : (
              <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Evaluación / Examen</th>
                      <th>Límite de Tiempo</th>
                      <th>Preguntas</th>
                      <th>Aprobación</th>
                      <th style={{ width: '60px' }}>Preguntas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evaluaciones?.map((e) => (
                      <tr key={e.id} style={{ background: selectedEval?.id === e.id ? 'var(--color-surface-2)' : 'none' }}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{e.titulo}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                            {e.descripcion.substring(0, 60)}...
                          </div>
                        </td>
                        <td>
                          {e.limiteTiempoMinutos} minutos
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          {e.preguntas.length} preguntas
                        </td>
                        <td>
                          <span className="badge badge-success">
                            {e.puntuacionMinimaAprobacion}% Mín.
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => setSelectedEval(e)}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.25rem 0.5rem' }}
                          >
                            <HelpCircle size={14} />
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

        {/* Detalle de preguntas de la evaluación seleccionada */}
        {selectedEval && (
          <div className="card animate-fadein">
            <div className="card-header" style={{ background: 'var(--color-surface-2)' }}>
              <div>
                <h3 style={{ fontSize: '1rem' }}>{selectedEval.titulo}</h3>
                <span className="badge badge-brand" style={{ marginTop: '0.25rem' }}>
                  {selectedEval.puntuacionMinimaAprobacion}% Requerido para Aprobar
                </span>
              </div>
              <button onClick={() => setSelectedEval(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Banco de Preguntas</h4>
                <button onClick={() => setShowQuestionModal(true)} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', borderColor: 'var(--color-brand-300)', color: 'var(--color-brand-600)' }}>
                  <PlusCircle size={14} />
                  Añadir Pregunta
                </button>
              </div>

              {selectedEval.preguntas.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                  <HelpCircle size={24} />
                  <p>No hay preguntas configuradas. Los candidatos reprobarán automáticamente.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {selectedEval.preguntas.map((preg, index) => (
                    <div key={preg.id} style={{ padding: '0.85rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-bg)' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                        {index + 1}. {preg.texto}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {preg.opciones.map((opc) => (
                          <div key={opc.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', paddingLeft: '0.5rem' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: opc.esCorrecta ? 'var(--color-success)' : '#CBD5E1' }} />
                            <span style={{ color: opc.esCorrecta ? 'var(--color-success)' : 'var(--color-text-secondary)', fontWeight: opc.esCorrecta ? 600 : 400 }}>
                              {opc.texto}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* MODAL: Crear Evaluación */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>Crear Nueva Evaluación</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Título de la Evaluación</label>
                <input type="text" className="form-control" placeholder="Ej: Examen de Aptitud Operativa" value={titulo} onChange={e => setTitulo(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea className="form-control" rows={3} placeholder="Instrucciones para el candidato/empleado..." value={descripcion} onChange={e => setDescripcion(e.target.value)} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Min. Aprobación (%)</label>
                  <input type="number" min={0} max={100} className="form-control" value={puntuacionMinima} onChange={e => setPuntuacionMinima(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tiempo Límite (Minutos)</label>
                  <input type="number" min={5} className="form-control" value={limiteTiempo} onChange={e => setLimiteTiempo(Number(e.target.value))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancelar</button>
              <button onClick={() => createEvalMutation.mutate()} disabled={!titulo || createEvalMutation.isPending} className="btn btn-primary">
                Guardar Examen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Agregar Pregunta */}
      {showQuestionModal && selectedEval && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Nueva Pregunta para: {selectedEval.titulo}</h3>
              <button onClick={() => setShowQuestionModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem', border: 'none', background: 'none' }}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Texto de la Pregunta</label>
                <textarea className="form-control" rows={3} placeholder="¿Cuál es el procedimiento adecuado para...?" value={pregTexto} onChange={e => setPregTexto(e.target.value)} />
              </div>

              <div style={{ marginTop: '1rem' }}>
                <label className="form-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Opciones de Respuesta</label>
                {opcionesText.map((opc, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <input
                      type="radio"
                      name="correct-option"
                      checked={correctOptionIdx === idx}
                      onChange={() => setCorrectOptionIdx(idx)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Opción ${idx + 1}`}
                      value={opc}
                      onChange={(e) => {
                        const newOpc = [...opcionesText];
                        newOpc[idx] = e.target.value;
                        setOpcionesText(newOpc);
                      }}
                    />
                  </div>
                ))}
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'block', marginTop: '0.25rem' }}>
                  * Selecciona el botón circular al lado de la opción correcta.
                </span>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowQuestionModal(false)} className="btn btn-secondary">Cancelar</button>
              <button onClick={() => addQuestionMutation.mutate(selectedEval.id)} disabled={!pregTexto || addQuestionMutation.isPending} className="btn btn-primary">
                Guardar Pregunta
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
