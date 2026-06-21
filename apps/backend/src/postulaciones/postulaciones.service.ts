import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { UpdatePostulacionEstadoDto } from './dto/postulacion.dto';

@Injectable()
export class PostulacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificacionesService: NotificacionesService,
  ) {}

  // ── Candidato aplica a vacante (CU-25) ────────────────────────────────────
  async apply(vacanteId: string, candidatoId: string, usuarioId: string) {
    const vacante = await this.prisma.vacante.findUnique({ where: { id: vacanteId } });
    if (!vacante || vacante.estado !== 'abierta') {
      throw new NotFoundException('Vacante no disponible');
    }

    const existing = await this.prisma.postulacion.findUnique({
      where: { candidatoId_vacanteId: { candidatoId, vacanteId } },
    });
    if (existing) {
      throw new ConflictException('Ya aplicaste a esta vacante');
    }

    const postulacion = await this.prisma.postulacion.create({
      data: { candidatoId, vacanteId },
      include: { vacante: { select: { titulo: true } }, candidato: true },
    });

    // Notificación al candidato
    await this.notificacionesService.crear({
      usuarioId,
      titulo: 'Postulación registrada',
      mensaje: `Tu postulación a "${vacante.titulo}" fue recibida exitosamente. Te notificaremos sobre el avance.`,
      tipo: 'exito',
    });

    await this.auditService.log({
      usuarioId,
      accion: 'APLICAR_VACANTE',
      entidadAfectada: 'Postulacion',
      entidadId: postulacion.id,
      detalle: { vacanteId, titulo: vacante.titulo },
    });

    return postulacion;
  }

  // ── Listar candidatos por vacante (CU-26) ─────────────────────────────────
  async findByVacante(vacanteId: string) {
    const vacante = await this.prisma.vacante.findUnique({ where: { id: vacanteId } });
    if (!vacante) throw new NotFoundException('Vacante no encontrada');

    return this.prisma.postulacion.findMany({
      where: { vacanteId },
      include: {
        candidato: {
          include: {
            documentos: { select: { id: true, tipo: true, nombreArchivo: true } },
            analisis: {
              where: { vacanteId },
              orderBy: { fechaAnalisis: 'desc' },
              take: 1,
              select: {
                id: true,
                puntuacionCompatibilidad: true,
                recomendacion: true,
                estadoJob: true,
                decisionAdmin: true,
              },
            },
          },
        },
      },
      orderBy: { fechaPostulacion: 'desc' },
    });
  }

  // ── Cambiar estado de postulación (Admin) ──────────────────────────────────
  async updateEstado(
    postulacionId: string,
    dto: UpdatePostulacionEstadoDto,
    adminId: string,
  ) {
    const postulacion = await this.prisma.postulacion.findUnique({
      where: { id: postulacionId },
      include: { candidato: { include: { usuario: true } } },
    });
    if (!postulacion) throw new NotFoundException('Postulación no encontrada');

    const updated = await this.prisma.postulacion.update({
      where: { id: postulacionId },
      data: {
        estado: dto.estado,
        observacionesRRHH: dto.observacionesRRHH,
      },
    });

    // Notificar al candidato sobre el cambio de estado
    const mensajesEstado: Record<string, string> = {
      EnProceso: 'Tu postulación está siendo revisada por el equipo de RRHH.',
      Aprobado: '¡Felicidades! Has sido aprobado en el proceso de selección.',
      Rechazado: 'Lamentamos informarte que no continuarás en este proceso. Te animamos a seguir postulando.',
    };

    if (mensajesEstado[dto.estado]) {
      await this.notificacionesService.crear({
        usuarioId: postulacion.candidato.usuarioId,
        titulo: `Actualización de tu postulación`,
        mensaje: mensajesEstado[dto.estado],
        tipo: dto.estado === 'Rechazado' ? 'advertencia' : 'info',
      });
    }

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'CAMBIAR_ESTADO_POSTULACION',
      entidadAfectada: 'Postulacion',
      entidadId: postulacionId,
      detalle: {
        nuevoEstado: dto.estado,
        candidatoId: postulacion.candidatoId,
      },
    });

    return updated;
  }

  // ── Ver mis postulaciones (candidato) ─────────────────────────────────────
  async findMias(candidatoId: string) {
    return this.prisma.postulacion.findMany({
      where: { candidatoId },
      include: {
        vacante: {
          select: {
            id: true,
            titulo: true,
            descripcion: true,
            estado: true,
            ubicacion: true,
            salarioOfrecido: true,
            departamento: { select: { nombre: true } },
          },
        },
      },
      orderBy: { fechaPostulacion: 'desc' },
    });
  }
}
