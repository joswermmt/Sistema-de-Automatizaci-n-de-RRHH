import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import {
  CreateCursoDto,
  UpdateCursoDto,
  CreateMaterialDto,
  InscribirCursoDto,
  ActualizarProgresoDto,
} from './dto/curso.dto';

@Injectable()
export class CursosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificacionesService: NotificacionesService,
  ) {}

  // ── CRUD Cursos ────────────────────────────────────────────────────────────
  async findAll(tipo?: string) {
    return this.prisma.curso.findMany({
      where: { estado: 'activo', ...(tipo && { tipo }) },
      include: {
        puestoObjetivo: { select: { nombrePuesto: true } },
        _count: { select: { materiales: true, inscripciones: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const curso = await this.prisma.curso.findUnique({
      where: { id },
      include: {
        materiales: { orderBy: { orden: 'asc' } },
        _count: { select: { inscripciones: true, evaluaciones: true } },
      },
    });
    if (!curso) throw new NotFoundException('Curso no encontrado');
    return curso;
  }

  async create(dto: CreateCursoDto, adminId: string) {
    const curso = await this.prisma.curso.create({
      data: {
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        duracionHoras: dto.duracionHoras,
        modalidad: dto.modalidad ?? 'virtual',
        tipo: dto.tipo ?? 'capacitacion',
        puestoObjetivoId: dto.puestoObjetivoId,
      },
    });

    // Si tiene puesto objetivo, inscribir automáticamente empleados de ese puesto (RF-07)
    if (dto.puestoObjetivoId) {
      await this.inscribirEmpleadosPorPuesto(curso.id, dto.puestoObjetivoId);
    }

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'CREAR_CURSO',
      entidadAfectada: 'Curso',
      entidadId: curso.id,
      detalle: { nombre: dto.nombre },
    });

    return curso;
  }

  async update(id: string, dto: UpdateCursoDto, adminId: string) {
    await this.findOne(id);
    const updated = await this.prisma.curso.update({ where: { id }, data: dto });
    await this.auditService.log({
      usuarioId: adminId, accion: 'ACTUALIZAR_CURSO', entidadAfectada: 'Curso', entidadId: id,
    });
    return updated;
  }

  // ── Materiales ─────────────────────────────────────────────────────────────
  async addMaterial(cursoId: string, dto: CreateMaterialDto, adminId: string) {
    await this.findOne(cursoId);
    const material = await this.prisma.materialCurso.create({
      data: { cursoId, ...dto, orden: dto.orden ?? 0 },
    });
    return material;
  }

  async removeMaterial(materialId: string, adminId: string) {
    await this.prisma.materialCurso.delete({ where: { id: materialId } });
    return { message: 'Material eliminado' };
  }

  // ── Inscripciones ──────────────────────────────────────────────────────────
  async inscribir(cursoId: string, dto: InscribirCursoDto, adminId: string) {
    await this.findOne(cursoId);

    // Verificar si ya está inscrito
    const existing = dto.candidatoId
      ? await this.prisma.inscripcionCurso.findUnique({
          where: { cursoId_candidatoId: { cursoId, candidatoId: dto.candidatoId } },
        })
      : dto.empleadoId
      ? await this.prisma.inscripcionCurso.findUnique({
          where: { cursoId_empleadoId: { cursoId, empleadoId: dto.empleadoId } },
        })
      : null;

    if (existing) throw new ConflictException('Ya está inscrito en este curso');

    const inscripcion = await this.prisma.inscripcionCurso.create({
      data: {
        cursoId,
        candidatoId: dto.candidatoId,
        empleadoId: dto.empleadoId,
      },
    });

    // Notificar al usuario inscrito
    if (dto.candidatoId) {
      const candidato = await this.prisma.candidato.findUnique({
        where: { id: dto.candidatoId },
        select: { usuarioId: true },
      });
      if (candidato) {
        const curso = await this.prisma.curso.findUnique({ where: { id: cursoId }, select: { nombre: true } });
        await this.notificacionesService.crear({
          usuarioId: candidato.usuarioId,
          titulo: 'Nuevo curso asignado',
          mensaje: `Has sido inscrito en el curso "${curso?.nombre}". ¡Puedes comenzar cuando desees!`,
          tipo: 'info',
        });
      }
    }

    return inscripcion;
  }

  // ── Progreso de materiales (RF-09) ─────────────────────────────────────────
  async actualizarProgreso(inscripcionId: string, dto: ActualizarProgresoDto, usuarioId: string) {
    const inscripcion = await this.prisma.inscripcionCurso.findUnique({
      where: { id: inscripcionId },
      include: { curso: { include: { materiales: true } } },
    });
    if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');

    // Actualizar o crear progreso del material
    await this.prisma.progresoMaterial.upsert({
      where: { inscripcionId_materialId: { inscripcionId, materialId: dto.materialId } },
      create: { inscripcionId, materialId: dto.materialId, completado: dto.completado },
      update: { completado: dto.completado, fechaAcceso: new Date() },
    });

    // Recalcular porcentaje de avance
    const totalMateriales = inscripcion.curso.materiales.length;
    const completados = await this.prisma.progresoMaterial.count({
      where: { inscripcionId, completado: true },
    });

    const porcentaje = totalMateriales > 0 ? (completados / totalMateriales) * 100 : 0;
    const estado =
      porcentaje >= 100 ? 'completado' : porcentaje > 0 ? 'en_progreso' : 'asignado';

    const updatedInscripcion = await this.prisma.inscripcionCurso.update({
      where: { id: inscripcionId },
      data: {
        porcentajeAvance: porcentaje,
        estado,
        fechaUltimoAcceso: new Date(),
        ...(estado === 'completado' && { fechaCompletado: new Date() }),
      },
    });

    return { porcentajeAvance: porcentaje, estado, updatedInscripcion };
  }

  async getMisInscripciones(candidatoId?: string, empleadoId?: string) {
    return this.prisma.inscripcionCurso.findMany({
      where: {
        ...(candidatoId && { candidatoId }),
        ...(empleadoId && { empleadoId }),
      },
      include: {
        curso: { include: { materiales: { orderBy: { orden: 'asc' } } } },
        progresos: true,
      },
      orderBy: { fechaAsignacion: 'desc' },
    });
  }

  // ── Inscripción automática por puesto (RF-07) ──────────────────────────────
  private async inscribirEmpleadosPorPuesto(cursoId: string, puestoId: string) {
    const empleados = await this.prisma.empleado.findMany({
      where: { puestoId, estado: 'activo' },
    });

    for (const emp of empleados) {
      await this.prisma.inscripcionCurso.upsert({
        where: { cursoId_empleadoId: { cursoId, empleadoId: emp.id } },
        create: { cursoId, empleadoId: emp.id },
        update: {},
      });
    }
  }
}
