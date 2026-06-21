import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { IAProvider, AnalisisIAResult } from './providers/ia.provider';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

export const IA_ANALISIS_QUEUE = 'ia-analisis';

@Injectable()
export class IaAnalisisService {
  private readonly logger = new Logger(IaAnalisisService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly iaProvider: IAProvider,
    @InjectQueue(IA_ANALISIS_QUEUE) private readonly analisisQueue: Queue,
  ) {}

  // ── Encolar análisis de CV (CU-16) ─────────────────────────────────────────
  async encolarAnalisis(
    candidatoId: string,
    documentoId: string,
    vacanteId: string | undefined,
    postulacionId: string | undefined,
    usuarioId: string,
  ) {
    // Verificar que el documento existe
    const documento = await this.prisma.documentoCandidato.findUnique({
      where: { id: documentoId },
    });
    if (!documento) throw new NotFoundException('Documento no encontrado');
    if (documento.candidatoId !== candidatoId) {
      throw new BadRequestException('El documento no pertenece al candidato');
    }
    if (!['application/pdf'].includes(documento.mimeType)) {
      throw new BadRequestException('Solo se pueden analizar archivos PDF');
    }

    // Crear registro de análisis con estado pending
    const analisis = await this.prisma.analisisIA.create({
      data: {
        candidatoId,
        documentoOrigenId: documentoId,
        vacanteId,
        postulacionId,
        estadoJob: 'pending',
      },
    });

    // Encolar el job
    const job = await this.analisisQueue.add(
      'analizar-cv',
      {
        analisisId: analisis.id,
        candidatoId,
        documentoId,
        vacanteId,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 10,
        removeOnFail: 5,
      },
    );

    // Guardar jobId
    await this.prisma.analisisIA.update({
      where: { id: analisis.id },
      data: { jobId: String(job.id) },
    });

    await this.auditService.log({
      usuarioId,
      accion: 'ENCOLAR_ANALISIS_IA',
      entidadAfectada: 'AnalisisIA',
      entidadId: analisis.id,
      detalle: { documentoId, vacanteId },
    });

    return {
      message: 'Análisis encolado exitosamente',
      analisisId: analisis.id,
      jobId: String(job.id),
    };
  }

  // ── Consultar estado del job ────────────────────────────────────────────────
  async getEstadoJob(analisisId: string) {
    const analisis = await this.prisma.analisisIA.findUnique({
      where: { id: analisisId },
      select: {
        id: true,
        estadoJob: true,
        puntuacionCompatibilidad: true,
        recomendacion: true,
        habilidadesDetectadas: true,
        fechaAnalisis: true,
        errorMessage: true,
      },
    });
    if (!analisis) throw new NotFoundException('Análisis no encontrado');
    return analisis;
  }

  // ── Resultado completo de análisis por postulación ─────────────────────────
  async getByPostulacion(postulacionId: string) {
    return this.prisma.analisisIA.findMany({
      where: { postulacionId },
      orderBy: { fechaAnalisis: 'desc' },
      include: {
        documentoOrigen: { select: { nombreArchivo: true, tipo: true } },
      },
    });
  }

  // ── Ranking de candidatos para una vacante (CU-20) ─────────────────────────
  async getRankingVacante(vacanteId: string) {
    const vacante = await this.prisma.vacante.findUnique({ where: { id: vacanteId } });
    if (!vacante) throw new NotFoundException('Vacante no encontrada');

    const analisis = await this.prisma.analisisIA.findMany({
      where: {
        vacanteId,
        estadoJob: 'done',
        puntuacionCompatibilidad: { not: null },
      },
      include: {
        candidato: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
            correo: true,
            cedula: true,
          },
        },
        postulacion: { select: { id: true, estado: true } },
      },
      orderBy: { puntuacionCompatibilidad: 'desc' },
    });

    return {
      vacante: { id: vacante.id, titulo: vacante.titulo },
      ranking: analisis.map((a, index) => ({
        posicion: index + 1,
        analisisId: a.id,
        candidato: a.candidato,
        puntuacion: a.puntuacionCompatibilidad,
        recomendacion: a.recomendacion,
        decisionAdmin: a.decisionAdmin,
        postulacionId: a.postulacion?.id,
        estadoPostulacion: a.postulacion?.estado,
      })),
    };
  }

  // ── Aprobar/rechazar recomendación IA (CU-21) ─────────────────────────────
  async decisionAdmin(
    analisisId: string,
    decision: string,
    observaciones: string | undefined,
    adminId: string,
  ) {
    const analisis = await this.prisma.analisisIA.findUnique({
      where: { id: analisisId },
    });
    if (!analisis) throw new NotFoundException('Análisis no encontrado');

    const updated = await this.prisma.analisisIA.update({
      where: { id: analisisId },
      data: {
        decisionAdmin: decision,
        observacionesAdmin: observaciones,
        adminUsuarioId: adminId,
        fechaDecision: new Date(),
      },
    });

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'DECISION_RECOMENDACION_IA',
      entidadAfectada: 'AnalisisIA',
      entidadId: analisisId,
      detalle: { decision, observaciones },
    });

    return updated;
  }

  // ── Procesamiento interno (llamado por el worker) ──────────────────────────
  async procesarAnalisis(
    analisisId: string,
    candidatoId: string,
    documentoId: string,
    vacanteId?: string,
  ): Promise<void> {
    try {
      // Marcar como en proceso
      await this.prisma.analisisIA.update({
        where: { id: analisisId },
        data: { estadoJob: 'processing' },
      });

      // 1. Obtener documento
      const documento = await this.prisma.documentoCandidato.findUnique({
        where: { id: documentoId },
      });
      if (!documento) throw new Error('Documento no encontrado');

      // 2. Extraer texto del PDF
      const textoExtraido = await this.extraerTextoPDF(documento.storagePath);

      // 3. Obtener datos de vacante para contexto
      let tituloVacante = 'Vacante general';
      let habilidadesRequeridas: string[] = [];

      if (vacanteId) {
        const vacante = await this.prisma.vacante.findUnique({
          where: { id: vacanteId },
        });
        if (vacante) {
          tituloVacante = vacante.titulo;
          habilidadesRequeridas = vacante.habilidadesRequeridas;
        }
      }

      // 4. Llamar al proveedor de IA
      const resultado: AnalisisIAResult = await this.iaProvider.analizarCV(
        textoExtraido,
        tituloVacante,
        habilidadesRequeridas,
      );

      // 5. Persistir resultado
      await this.prisma.analisisIA.update({
        where: { id: analisisId },
        data: {
          textoExtraido,
          habilidadesDetectadas: resultado.habilidadesDetectadas,
          experienciaDetectada: resultado.experienciaDetectada,
          formacionDetectada: resultado.formacionDetectada,
          puntuacionCompatibilidad: resultado.puntuacionCompatibilidad,
          recomendacion: resultado.recomendacion,
          observacionesIA: resultado.observacionesIA,
          estadoJob: 'done',
          fechaAnalisis: new Date(),
        },
      });

      this.logger.log(
        `Análisis ${analisisId} completado. Score: ${resultado.puntuacionCompatibilidad}`,
      );
    } catch (error) {
      this.logger.error(`Error procesando análisis ${analisisId}:`, error);

      await this.prisma.analisisIA.update({
        where: { id: analisisId },
        data: {
          estadoJob: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Error desconocido',
        },
      });

      throw error; // Dejar que BullMQ reintente
    }
  }

  // ── Extracción de texto PDF ────────────────────────────────────────────────
  private async extraerTextoPDF(storagePath: string): Promise<string> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require('pdf-parse');
      const buffer = fs.readFileSync(storagePath);
      const data = await pdfParse(buffer);
      return data.text || '';
    } catch (error) {
      this.logger.warn(`No se pudo extraer texto del PDF: ${error}`);
      return '[No se pudo extraer el texto del documento PDF]';
    }
  }
}
