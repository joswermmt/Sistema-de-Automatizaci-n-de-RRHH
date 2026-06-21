import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as ExcelJS from 'exceljs';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit');
import { PassThrough } from 'stream';


@Injectable()
export class ReportesService {
  private readonly logger = new Logger(ReportesService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── RF-23: Reporte de candidatos ───────────────────────────────────────────
  async reporteCandidatos(filtros?: { estado?: string; vacanteId?: string }) {
    const candidatos = await this.prisma.candidato.findMany({
      where: {
        ...(filtros?.estado && { estadoPostulacionGeneral: filtros.estado }),
        ...(filtros?.vacanteId && {
          postulaciones: { some: { vacanteId: filtros.vacanteId } },
        }),
      },
      include: {
        postulaciones: {
          include: { vacante: { select: { titulo: true } } },
        },
        _count: { select: { documentos: true, postulaciones: true } },
      },
    });

    const resumen = {
      total: candidatos.length,
      porEstado: this.agruparPor(candidatos, 'estadoPostulacionGeneral'),
    };

    return { resumen, candidatos };
  }

  // ── RF-24: Reporte de capacitaciones ──────────────────────────────────────
  async reporteCapacitaciones() {
    const inscripciones = await this.prisma.inscripcionCurso.findMany({
      include: {
        curso: { select: { nombre: true, tipo: true } },
      },
    });

    const completadas = inscripciones.filter((i) => i.estado === 'completado').length;
    const enProgreso = inscripciones.filter((i) => i.estado === 'en_progreso').length;
    const asignadas = inscripciones.filter((i) => i.estado === 'asignado').length;

    const cursos = await this.prisma.curso.findMany({
      where: { estado: 'activo' },
      include: {
        _count: { select: { inscripciones: true, materiales: true } },
      },
    });

    return {
      resumen: { total: inscripciones.length, completadas, enProgreso, asignadas },
      cursos,
    };
  }

  // ── RF-25/26: Reporte de evaluaciones ─────────────────────────────────────
  async reporteEvaluaciones() {
    const intentos = await this.prisma.intentoEvaluacion.findMany({
      where: { NOT: { estado: 'en_progreso' } },
      include: {
        evaluacion: { select: { titulo: true, puntuacionMinimaAprobacion: true } },
      },
    });

    const aprobados = intentos.filter((i) => i.estado === 'Aprobado').length;
    const reprobados = intentos.filter((i) => i.estado === 'Reprobado').length;
    const requiereRevision = intentos.filter((i) => i.estado === 'RequiereRevision').length;

    const evaluaciones = await this.prisma.evaluacion.findMany({
      include: {
        _count: { select: { intentos: true, preguntas: true } },
      },
    });

    return {
      resumen: {
        total: intentos.length,
        aprobados,
        reprobados,
        requiereRevision,
        tasaAprobacion: intentos.length > 0 ? ((aprobados / intentos.length) * 100).toFixed(1) : 0,
      },
      evaluaciones,
    };
  }

  // ── CU-22: Reporte inteligente de selección IA ────────────────────────────
  async reporteSeleccionIA(vacanteId?: string) {
    const analisis = await this.prisma.analisisIA.findMany({
      where: {
        estadoJob: 'done',
        ...(vacanteId && { vacanteId }),
      },
      include: {
        candidato: {
          select: { nombres: true, apellidos: true, correo: true },
        },
        vacante: { select: { titulo: true } },
      },
      orderBy: { puntuacionCompatibilidad: 'desc' },
    });

    const continuar = analisis.filter((a) => a.recomendacion === 'Continuar').length;
    const noContinuar = analisis.filter((a) => a.recomendacion === 'NoContinuar').length;
    const revisar = analisis.filter((a) => a.recomendacion === 'RevisarManual').length;

    const promedio = analisis.length > 0
      ? analisis.reduce((s, a) => s + (a.puntuacionCompatibilidad ?? 0), 0) / analisis.length
      : 0;

    return {
      resumen: {
        total: analisis.length,
        continuar,
        noContinuar,
        revisar,
        promedioCompatibilidad: parseFloat(promedio.toFixed(1)),
      },
      analisis,
    };
  }

  // ── Dashboard KPIs (admin) ─────────────────────────────────────────────────
  async kpisDashboard() {
    const [
      totalCandidatos,
      totalVacantes,
      vacanteAbiertas,
      totalEmpleados,
      inscripcionesActivas,
      evaluacionesHoy,
    ] = await Promise.all([
      this.prisma.candidato.count(),
      this.prisma.vacante.count(),
      this.prisma.vacante.count({ where: { estado: 'abierta' } }),
      this.prisma.empleado.count({ where: { estado: 'activo' } }),
      this.prisma.inscripcionCurso.count({ where: { estado: { in: ['asignado', 'en_progreso'] } } }),
      this.prisma.intentoEvaluacion.count({
        where: { fechaInicio: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
    ]);

    return {
      totalCandidatos,
      totalVacantes,
      vacanteAbiertas,
      totalEmpleados,
      inscripcionesActivas,
      evaluacionesHoy,
    };
  }

  // ── Exportar a Excel ───────────────────────────────────────────────────────
  async exportarExcel(tipo: 'candidatos' | 'evaluaciones' | 'capacitaciones'): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema RRHH Molinos del Higuamo';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(tipo.toUpperCase(), {
      properties: { tabColor: { argb: '1A3A5C' } },
    });

    // Estilo de encabezado
    const headerStyle = {
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: '1A3A5C' } } as ExcelJS.Fill,
      font: { bold: true, color: { argb: 'FFFFFF' }, size: 11 },
      alignment: { vertical: 'middle' as const, horizontal: 'center' as const },
    };

    if (tipo === 'candidatos') {
      sheet.columns = [
        { header: 'Nombres', key: 'nombres', width: 25 },
        { header: 'Apellidos', key: 'apellidos', width: 25 },
        { header: 'Cédula', key: 'cedula', width: 15 },
        { header: 'Correo', key: 'correo', width: 30 },
        { header: 'Estado', key: 'estado', width: 15 },
        { header: 'Fecha Registro', key: 'fechaRegistro', width: 20 },
        { header: 'Postulaciones', key: 'postulaciones', width: 15 },
      ];

      sheet.getRow(1).eachCell((cell) => {
        Object.assign(cell, headerStyle);
      });

      const { candidatos } = await this.reporteCandidatos();
      candidatos.forEach((c) => {
        sheet.addRow({
          nombres: c.nombres,
          apellidos: c.apellidos,
          cedula: c.cedula ?? 'N/A',
          correo: c.correo,
          estado: c.estadoPostulacionGeneral ?? 'disponible',
          fechaRegistro: c.fechaRegistro?.toLocaleDateString('es-DO'),
          postulaciones: c._count.postulaciones,
        });
      });
    } else if (tipo === 'evaluaciones') {
      sheet.columns = [
        { header: 'Evaluación', key: 'evaluacion', width: 30 },
        { header: 'Total Intentos', key: 'total', width: 15 },
        { header: 'Aprobados', key: 'aprobados', width: 15 },
        { header: 'Reprobados', key: 'reprobados', width: 15 },
        { header: 'Preguntas', key: 'preguntas', width: 15 },
      ];
      sheet.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));

      const { evaluaciones } = await this.reporteEvaluaciones();
      evaluaciones.forEach((e) => {
        sheet.addRow({
          evaluacion: e.titulo,
          total: e._count.intentos,
          aprobados: 0,
          reprobados: 0,
          preguntas: e._count.preguntas,
        });
      });
    }

    return Buffer.from(await workbook.xlsx.writeBuffer() as ArrayBuffer);
  }

  // ── Exportar a PDF ─────────────────────────────────────────────────────────
  exportarPDF(titulo: string, datos: Record<string, unknown>[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const buffers: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Encabezado
      doc
        .fontSize(20)
        .fillColor('#1A3A5C')
        .text('Molinos del Higuamo', { align: 'center' })
        .fontSize(14)
        .fillColor('#333')
        .text(`Reporte: ${titulo}`, { align: 'center' })
        .fontSize(10)
        .fillColor('#666')
        .text(`Generado: ${new Date().toLocaleString('es-DO')}`, { align: 'center' })
        .moveDown(2);

      // Tabla de datos
      if (datos.length > 0) {
        const keys = Object.keys(datos[0]);
        const colWidth = (doc.page.width - 100) / keys.length;

        // Encabezados
        doc.fillColor('#1A3A5C').fontSize(9);
        keys.forEach((key, i) => {
          doc.text(key.toUpperCase(), 50 + i * colWidth, doc.y, {
            width: colWidth,
            align: 'center',
          });
        });
        doc.moveDown(0.5);

        // Filas
        doc.fillColor('#333').fontSize(8);
        datos.slice(0, 100).forEach((row, rowIdx) => {
          const y = doc.y;
          if (rowIdx % 2 === 0) {
            doc.rect(50, y - 2, doc.page.width - 100, 16).fill('#F0F4F8');
          }
          doc.fillColor('#333');
          keys.forEach((key, i) => {
            const val = row[key] ?? '';
            doc.text(String(val).substring(0, 30), 50 + i * colWidth, y, {
              width: colWidth,
              align: 'left',
            });
          });
          doc.moveDown(0.8);
        });
      } else {
        doc.text('No hay datos disponibles para este reporte.', { align: 'center' });
      }

      doc.end();
    });
  }

  // ── Utilidades ─────────────────────────────────────────────────────────────
  private agruparPor<T>(items: T[], campo: keyof T): Record<string, number> {
    return items.reduce(
      (acc, item) => {
        const key = String(item[campo] ?? 'sin_estado');
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );
  }
}
