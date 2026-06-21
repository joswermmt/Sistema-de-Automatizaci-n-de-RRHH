import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { FileDown, Users, BookOpen, ClipboardList, Sparkles, Loader, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminReportesPage() {
  const [selectedReport, setSelectedReport] = useState<'candidatos' | 'capacitaciones' | 'evaluaciones' | 'seleccion-ia'>('candidatos');
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['reporte-data', selectedReport],
    queryFn: async () => {
      let endpoint = '';
      if (selectedReport === 'candidatos') endpoint = '/reportes/candidatos';
      else if (selectedReport === 'capacitaciones') endpoint = '/reportes/capacitaciones';
      else if (selectedReport === 'evaluaciones') endpoint = '/reportes/evaluaciones';
      else if (selectedReport === 'seleccion-ia') endpoint = '/reportes/seleccion-ia';

      const { data } = await api.get(endpoint);
      return data;
    },
  });

  const exportExcel = async () => {
    setIsExporting('excel');
    try {
      // Endpoint de exportar a Excel
      const response = await api.get(`/reportes/excel?tipo=${selectedReport}`, {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Reporte_${selectedReport}_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Reporte Excel descargado correctamente');
    } catch (err) {
      toast.error('Error al exportar reporte Excel');
    } finally {
      setIsExporting(null);
    }
  };

  const exportPdf = async () => {
    setIsExporting('pdf');
    try {
      const response = await api.get(`/reportes/pdf?tipo=${selectedReport}`, {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data], {
        type: 'application/pdf',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Reporte_${selectedReport}_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Reporte PDF descargado correctamente');
    } catch (err) {
      toast.error('Error al exportar reporte PDF');
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div>
          <h1 className="page-title">Módulo de Reportes y Estadísticas</h1>
          <p className="page-subtitle">Generación de informes de gestión, avance de cursos, calificaciones y análisis de selección IA</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body" style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'candidatos', label: 'Bolsa de Candidatos', icon: <Users size={16} /> },
            { id: 'capacitaciones', label: 'Capacitaciones', icon: <BookOpen size={16} /> },
            { id: 'evaluaciones', label: 'Evaluaciones', icon: <ClipboardList size={16} /> },
            { id: 'seleccion-ia', label: 'Compatibilidad IA', icon: <Sparkles size={16} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedReport(tab.id as any)}
              className={`btn btn-sm ${selectedReport === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Acciones de exportación */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          onClick={exportExcel}
          disabled={isLoading || isExporting !== null}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: '#22C55E', color: '#15803D' }}
        >
          <FileDown size={18} />
          {isExporting === 'excel' ? 'Exportando...' : 'Descargar Excel'}
        </button>
        <button
          onClick={exportPdf}
          disabled={isLoading || isExporting !== null}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: '#EF4444', color: '#B91C1C' }}
        >
          <FileDown size={18} />
          {isExporting === 'pdf' ? 'Exportando...' : 'Descargar PDF'}
        </button>
      </div>

      {/* Resumen KPIs del reporte */}
      {isLoading ? (
        <div className="card">
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 1rem' }}>
            <Loader className="animate-spin" size={32} style={{ color: 'var(--color-brand-600)' }} />
            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>Cargando datos del informe...</p>
          </div>
        </div>
      ) : (
        <div className="animate-fadein">
          {/* Tarjetas KPI según reporte */}
          {selectedReport === 'candidatos' && reportData?.resumen && (
            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DBEAFE' }}>
                  <Users size={22} style={{ color: '#1A6FCC' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.total}</div>
                  <div className="kpi-label">Total Candidatos</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#FEF9C3' }}>
                  <Users size={22} style={{ color: '#D97706' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.porEstado?.en_proceso ?? 0}</div>
                  <div className="kpi-label">En Proceso de Selección</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DCFCE7' }}>
                  <Users size={22} style={{ color: '#15803D' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.porEstado?.contratado ?? 0}</div>
                  <div className="kpi-label">Contratados</div>
                </div>
              </div>
            </div>
          )}

          {selectedReport === 'capacitaciones' && reportData?.resumen && (
            <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DBEAFE' }}>
                  <BookOpen size={22} style={{ color: '#1A6FCC' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.total}</div>
                  <div className="kpi-label">Inscripciones Totales</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DCFCE7' }}>
                  <BookOpen size={22} style={{ color: '#15803D' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.completadas}</div>
                  <div className="kpi-label">Cursos Completados</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#FEF9C3' }}>
                  <BookOpen size={22} style={{ color: '#D97706' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.enProgreso}</div>
                  <div className="kpi-label">En Progreso</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#F3F4F6' }}>
                  <BookOpen size={22} style={{ color: '#4B5563' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.asignadas}</div>
                  <div className="kpi-label">Asignados</div>
                </div>
              </div>
            </div>
          )}

          {selectedReport === 'evaluaciones' && reportData?.resumen && (
            <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DBEAFE' }}>
                  <ClipboardList size={22} style={{ color: '#1A6FCC' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.total}</div>
                  <div className="kpi-label">Intentos Evaluados</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DCFCE7' }}>
                  <ClipboardList size={22} style={{ color: '#15803D' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.aprobados}</div>
                  <div className="kpi-label">Aprobados</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#FEE2E2' }}>
                  <ClipboardList size={22} style={{ color: '#B91C1C' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.reprobados}</div>
                  <div className="kpi-label">Reprobados</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#EDE9FE' }}>
                  <ClipboardList size={22} style={{ color: '#8B5CF6' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.tasaAprobacion}%</div>
                  <div className="kpi-label">Tasa de Aprobación</div>
                </div>
              </div>
            </div>
          )}

          {selectedReport === 'seleccion-ia' && reportData?.resumen && (
            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DBEAFE' }}>
                  <Sparkles size={22} style={{ color: '#1A6FCC' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.total}</div>
                  <div className="kpi-label">Perfiles Analizados</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#DCFCE7' }}>
                  <Sparkles size={22} style={{ color: '#15803D' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.continuar}</div>
                  <div className="kpi-label">Recomendados (Continuar)</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#EDE9FE' }}>
                  <Sparkles size={22} style={{ color: '#8B5CF6' }} />
                </div>
                <div>
                  <div className="kpi-value">{reportData.resumen.promedioCompatibilidad}%</div>
                  <div className="kpi-label">Promedio de Match</div>
                </div>
              </div>
            </div>
          )}

          {/* Tabla de Detalle */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '0.95rem' }}>Detalle de Datos Registrados</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {selectedReport === 'candidatos' && (
                <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Candidato</th>
                        <th>Cédula</th>
                        <th>Correo</th>
                        <th>Teléfono</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData?.candidatos?.map((c: any) => (
                        <tr key={c.id}>
                          <td style={{ fontWeight: 600 }}>{c.nombres} {c.apellidos}</td>
                          <td>{c.cedula ?? 'N/A'}</td>
                          <td>{c.correo}</td>
                          <td>{c.telefono ?? 'N/A'}</td>
                          <td>
                            <span className={`badge ${c.estadoPostulacionGeneral === 'contratado' ? 'badge-success' : c.estadoPostulacionGeneral === 'en_proceso' ? 'badge-warning' : c.estadoPostulacionGeneral === 'descartado' ? 'badge-danger' : 'badge-gray'}`}>
                              {c.estadoPostulacionGeneral}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedReport === 'capacitaciones' && (
                <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Curso</th>
                        <th>Tipo de Curso</th>
                        <th>Inscritos</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData?.cursos?.map((cur: any) => (
                        <tr key={cur.id}>
                          <td style={{ fontWeight: 600 }}>{cur.nombre}</td>
                          <td>
                            <span className="badge badge-brand">{cur.tipo}</span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{cur._count?.inscripciones ?? 0} estudiantes</td>
                          <td>
                            <span className={`badge ${cur.estado === 'activo' ? 'badge-success' : 'badge-danger'}`}>
                              {cur.estado}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedReport === 'evaluaciones' && (
                <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Evaluación</th>
                        <th>Preguntas</th>
                        <th>Total Intentos</th>
                        <th>Mínimo Requerido</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData?.evaluaciones?.map((ev: any) => (
                        <tr key={ev.id}>
                          <td style={{ fontWeight: 600 }}>{ev.titulo}</td>
                          <td style={{ fontWeight: 600 }}>{ev._count?.preguntas ?? 0} preguntas</td>
                          <td style={{ fontWeight: 600 }}>{ev._count?.intentos ?? 0} intentos</td>
                          <td>
                            <span className="badge badge-success">{ev.puntuacionMinimaAprobacion}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedReport === 'seleccion-ia' && (
                <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Candidato</th>
                        <th>Vacante</th>
                        <th>Habilidades Extraídas</th>
                        <th>Match IA</th>
                        <th>Recomendación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData?.analisis?.map((an: any) => (
                        <tr key={an.id}>
                          <td style={{ fontWeight: 600 }}>{an.candidato?.nombres} {an.candidato?.apellidos}</td>
                          <td>{an.vacante?.titulo}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                              {an.habilidades?.slice(0, 3).map((h: string) => (
                                <span key={h} className="chip" style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem' }}>{h}</span>
                              ))}
                              {an.habilidades?.length > 3 && <span style={{ fontSize: '0.7rem' }}>+{an.habilidades.length - 3}</span>}
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${an.puntuacionCompatibilidad >= 75 ? 'badge-success' : an.puntuacionCompatibilidad >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ fontWeight: 700 }}>
                              {an.puntuacionCompatibilidad}%
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${an.recomendacion === 'Continuar' ? 'badge-success' : an.recomendacion === 'NoContinuar' ? 'badge-danger' : 'badge-warning'}`}>
                              {an.recomendacion}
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
      )}
    </div>
  );
}
