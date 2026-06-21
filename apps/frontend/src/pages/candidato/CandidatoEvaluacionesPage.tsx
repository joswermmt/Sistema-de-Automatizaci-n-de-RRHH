import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { ClipboardList, Clock, AlertTriangle, CheckCircle, XCircle, ArrowRight, ArrowLeft, Send, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface Opcion {
  id: string;
  texto: string;
}

interface Pregunta {
  id: string;
  texto: string;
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

interface Intento {
  id: string;
  estado: string;
  fechaInicio: string;
  puntuacionObtenida?: number;
  evaluacion: Evaluacion;
  respuestas: Array<{
    preguntaId: string;
    opcionId: string;
  }>;
}

export default function CandidatoEvaluacionesPage() {
  const queryClient = useQueryClient();
  const [activeIntento, setActiveIntento] = useState<Intento | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({}); // preguntaId -> opcionId
  const [timeLeft, setTimeLeft] = useState<number | null>(null); // in seconds
  const [showResult, setShowResult] = useState<{
    score: number;
    approved: boolean;
    threshold: number;
  } | null>(null);

  // Listar evaluaciones disponibles
  const { data: evaluaciones, isLoading: loadingEvals } = useQuery<Evaluacion[]>({
    queryKey: ['candidato-evaluaciones'],
    queryFn: async () => {
      const { data } = await api.get('/evaluaciones');
      return data;
    },
  });

  // Exámenes ya intentados
  const { data: intentos } = useQuery<Intento[]>({
    queryKey: ['candidato-intentos'],
    queryFn: async () => {
      const { data } = await api.get('/evaluaciones/intentos/mios');
      return data;
    },
  });

  // Temporizador para examen activo
  useEffect(() => {
    if (!activeIntento || timeLeft === null) return;
    if (timeLeft <= 0) {
      handleFinalizarExamen();
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft(timeLeft - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [activeIntento, timeLeft]);

  const iniciarExamenMutation = useMutation({
    mutationFn: async (evalId: string) => {
      const { data } = await api.post(`/evaluaciones/${evalId}/intentos`);
      return data;
    },
    onSuccess: (data: Intento) => {
      setActiveIntento(data);
      setCurrentQuestionIdx(0);
      setShowResult(null);
      // Pre-cargar respuestas previas si el intento ya tenía
      const prevAnswers: Record<string, string> = {};
      data.respuestas?.forEach(r => {
        prevAnswers[r.preguntaId] = r.opcionId;
      });
      setSelectedAnswers(prevAnswers);

      // Calcular tiempo restante en segundos
      const durationSeconds = data.evaluacion.limiteTiempoMinutos * 60;
      const elapsedSeconds = Math.floor((Date.now() - new Date(data.fechaInicio).getTime()) / 1000);
      setTimeLeft(Math.max(0, durationSeconds - elapsedSeconds));
      toast.success('¡Examen iniciado!');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'No se pudo iniciar el examen';
      toast.error(msg);
    },
  });

  const responderMutation = useMutation({
    mutationFn: async ({ preguntaId, opcionId }: { preguntaId: string; opcionId: string }) => {
      if (!activeIntento) return;
      await api.post(`/evaluaciones/intentos/${activeIntento.id}/responder`, {
        preguntaId,
        opcionId,
      });
    },
    onSuccess: (_, variables) => {
      setSelectedAnswers(prev => ({
        ...prev,
        [variables.preguntaId]: variables.opcionId,
      }));
    },
  });

  const finalizarMutation = useMutation({
    mutationFn: async () => {
      if (!activeIntento) return;
      const { data } = await api.post(`/evaluaciones/intentos/${activeIntento.id}/finalizar`, {});
      return data;
    },
    onSuccess: (data) => {
      toast.success('Examen enviado y corregido exitosamente');
      setShowResult({
        score: data.puntuacionObtenida,
        approved: data.estado === 'Aprobado',
        threshold: activeIntento?.evaluacion.puntuacionMinimaAprobacion ?? 70,
      });
      setActiveIntento(null);
      setTimeLeft(null);
      queryClient.invalidateQueries({ queryKey: ['candidato-intentos'] });
    },
    onError: () => toast.error('Error al finalizar el examen'),
  });

  const handleSelectOpcion = (preguntaId: string, opcionId: string) => {
    responderMutation.mutate({ preguntaId, opcionId });
  };

  const handleFinalizarExamen = () => {
    finalizarMutation.mutate();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loadingEvals) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Cargando evaluaciones...</p>
      </div>
    );
  }

  // ── 1. Modo Examen Activo ──────────────────────────────────────────────────
  if (activeIntento) {
    const currentQuestion = activeIntento.evaluacion.preguntas[currentQuestionIdx];
    const totalQuestions = activeIntento.evaluacion.preguntas.length;

    return (
      <div style={{ maxWidth: '720px', margin: '2rem auto' }} className="animate-fadein">
        {/* Top bar con temporizador */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: '#F8FAFC', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0', borderBottom: 'none' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{activeIntento.evaluacion.titulo}</h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
              Pregunta {currentQuestionIdx + 1} de {totalQuestions}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: (timeLeft ?? 0) < 60 ? 'var(--color-error)' : 'var(--color-brand-600)', fontWeight: 700, fontSize: '1.1rem', background: 'white', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <Clock size={18} className={(timeLeft ?? 0) < 60 ? 'animate-pulse' : ''} />
            <span>{timeLeft !== null ? formatTime(timeLeft) : '--:--'}</span>
          </div>
        </div>

        {/* Cuerpo de la pregunta */}
        <div className="card" style={{ borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', borderTop: 'none' }}>
          <div className="card-body" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', fontWeight: 600 }}>
              {currentQuestionIdx + 1}. {currentQuestion.texto}
            </h3>

            {/* Opciones */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
              {currentQuestion.opciones.map((opc) => {
                const selected = selectedAnswers[currentQuestion.id] === opc.id;
                return (
                  <div
                    key={opc.id}
                    onClick={() => handleSelectOpcion(currentQuestion.id, opc.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '1rem',
                      border: '1.5px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      background: selected ? 'var(--color-brand-50)' : 'white',
                      borderColor: selected ? 'var(--color-brand-500)' : 'var(--color-border)',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <input
                      type="radio"
                      name={`pregunta-${currentQuestion.id}`}
                      checked={selected}
                      onChange={() => {}}
                    />
                    <span style={{ fontSize: '0.9rem', fontWeight: selected ? 600 : 400 }}>
                      {opc.texto}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Navegación */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                disabled={currentQuestionIdx === 0}
                onClick={() => setCurrentQuestionIdx(currentQuestionIdx - 1)}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <ArrowLeft size={14} />
                Anterior
              </button>

              {currentQuestionIdx < totalQuestions - 1 ? (
                <button
                  onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  Siguiente
                  <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  onClick={handleFinalizarExamen}
                  disabled={finalizarMutation.isPending}
                  className="btn btn-success btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <Send size={14} />
                  Enviar Examen
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── 2. Pantalla de Resultados ──────────────────────────────────────────────
  if (showResult) {
    return (
      <div style={{ maxWidth: '500px', margin: '3rem auto', textAlign: 'center' }} className="animate-fadein">
        <div className="card">
          <div className="card-body" style={{ padding: '3rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              {showResult.approved ? (
                <CheckCircle size={64} style={{ color: 'var(--color-success)' }} />
              ) : (
                <XCircle size={64} style={{ color: 'var(--color-error)' }} />
              )}
            </div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
              {showResult.approved ? '¡Examen Aprobado!' : 'Examen Reprobado'}
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              {showResult.approved
                ? '¡Felicidades! Has superado el umbral requerido para esta evaluación.'
                : 'Lamentablemente no has alcanzado la puntuación de aprobación requerida.'}
            </p>

            <div style={{ background: 'var(--color-bg)', padding: '1rem', borderRadius: 'var(--radius-lg)', marginBottom: '2rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>CALIFICACIÓN OBTENIDA</div>
              <div style={{ fontSize: '3rem', fontWeight: 800, color: showResult.approved ? 'var(--color-success)' : 'var(--color-error)', lineHeight: 1, margin: '0.5rem 0' }}>
                {showResult.score}%
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                Mínimo requerido: {showResult.threshold}%
              </div>
            </div>

            <button onClick={() => setShowResult(null)} className="btn btn-primary btn-block">
              Aceptar y Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. Listado de Evaluaciones Disponibles ─────────────────────────────────
  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Evaluaciones y Exámenes</h1>
          <p className="page-subtitle">Completa las pruebas psicométricas y exámenes técnicos requeridos para tu puesto</p>
        </div>
      </div>

      <div className="grid-2">
        {/* Evaluaciones Activas */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Exámenes Disponibles</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {evaluaciones?.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={32} />
                <p>No tienes evaluaciones asignadas por el momento.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {evaluaciones?.map((ev) => {
                  const yaHecho = intentos?.some(i => i.evaluacion.id === ev.id && i.estado !== 'en_progreso');
                  return (
                    <div key={ev.id} style={{ padding: '1.25rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ overflow: 'hidden', marginRight: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{ev.titulo}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {ev.descripcion}
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.7rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>
                          <span>⏱ {ev.limiteTiempoMinutos} min.</span>
                          <span>🎯 {ev.puntuacionMinimaAprobacion}% aprob.</span>
                        </div>
                      </div>
                      {yaHecho ? (
                        <span className="badge badge-success">Completado</span>
                      ) : (
                        <button
                          onClick={() => iniciarExamenMutation.mutate(ev.id)}
                          disabled={iniciarExamenMutation.isPending}
                          className="btn btn-primary btn-sm"
                        >
                          Iniciar Examen
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Historial de Intentos */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '0.95rem' }}>Mis Resultados Previos</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {!intentos || intentos.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={32} />
                <p>Aún no has completado ninguna evaluación.</p>
              </div>
            ) : (
              <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Examen</th>
                      <th>Calificación</th>
                      <th>Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intentos.map((int) => (
                      <tr key={int.id}>
                        <td style={{ fontSize: '0.8rem' }}>
                          {new Date(int.fechaInicio).toLocaleDateString()}
                        </td>
                        <td style={{ fontWeight: 600 }}>{int.evaluacion.titulo}</td>
                        <td style={{ fontWeight: 600 }}>{int.puntuacionObtenida}%</td>
                        <td>
                          <span className={`badge ${int.estado === 'Aprobado' ? 'badge-success' : 'badge-danger'}`}>
                            {int.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
