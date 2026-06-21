import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateVacanteDto, UpdateVacanteDto, CreateCriterioDto } from './dto/vacante.dto';

@Injectable()
export class VacantesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // ── Listado público (solo abiertas) ───────────────────────────────────────
  async findPublicas(search?: string) {
    return this.prisma.vacante.findMany({
      where: {
        estado: 'abierta',
        ...(search && {
          OR: [
            { titulo: { contains: search, mode: 'insensitive' } },
            { descripcion: { contains: search, mode: 'insensitive' } },
            { ubicacion: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        departamento: { select: { nombre: true, fabrica: { select: { nombre: true } } } },
        puesto: { select: { nombrePuesto: true } },
        _count: { select: { postulaciones: true } },
      },
      orderBy: { fechaPublicacion: 'desc' },
    });
  }

  // ── Listado admin (todas) ──────────────────────────────────────────────────
  async findAll(estado?: string) {
    return this.prisma.vacante.findMany({
      where: estado ? { estado } : undefined,
      include: {
        departamento: { select: { nombre: true } },
        puesto: { select: { nombrePuesto: true } },
        _count: { select: { postulaciones: true } },
      },
      orderBy: { fechaPublicacion: 'desc' },
    });
  }

  async findOne(id: string) {
    const vacante = await this.prisma.vacante.findUnique({
      where: { id },
      include: {
        departamento: { include: { fabrica: true } },
        puesto: true,
        criterios: true,
        _count: { select: { postulaciones: true } },
      },
    });
    if (!vacante) throw new NotFoundException('Vacante no encontrada');
    return vacante;
  }

  async create(dto: CreateVacanteDto, usuarioId: string) {
    const vacante = await this.prisma.vacante.create({
      data: {
        titulo: dto.titulo,
        descripcion: dto.descripcion,
        departamentoId: dto.departamentoId,
        puestoId: dto.puestoId,
        requisitosAcademicos: dto.requisitosAcademicos,
        experienciaRequerida: dto.experienciaRequerida,
        habilidadesRequeridas: dto.habilidadesRequeridas ?? [],
        ubicacion: dto.ubicacion,
        salarioOfrecido: dto.salarioOfrecido,
        fechaCierre: dto.fechaCierre ? new Date(dto.fechaCierre) : undefined,
        creadoPorUsuarioId: usuarioId,
      },
      include: { departamento: true, puesto: true },
    });

    await this.auditService.log({
      usuarioId,
      accion: 'CREAR_VACANTE',
      entidadAfectada: 'Vacante',
      entidadId: vacante.id,
      detalle: { titulo: vacante.titulo },
    });

    return vacante;
  }

  async update(id: string, dto: UpdateVacanteDto, usuarioId: string) {
    await this.findOne(id);

    const vacante = await this.prisma.vacante.update({
      where: { id },
      data: {
        ...dto,
        fechaCierre: dto.fechaCierre ? new Date(dto.fechaCierre) : undefined,
      },
      include: { departamento: true, puesto: true },
    });

    await this.auditService.log({
      usuarioId,
      accion: 'ACTUALIZAR_VACANTE',
      entidadAfectada: 'Vacante',
      entidadId: id,
      detalle: { cambios: Object.keys(dto) },
    });

    return vacante;
  }

  async remove(id: string, usuarioId: string) {
    await this.findOne(id);

    // Cierre lógico en lugar de eliminación física
    await this.prisma.vacante.update({
      where: { id },
      data: { estado: 'cerrada' },
    });

    await this.auditService.log({
      usuarioId,
      accion: 'CERRAR_VACANTE',
      entidadAfectada: 'Vacante',
      entidadId: id,
    });

    return { message: 'Vacante cerrada correctamente' };
  }

  // ── Criterios de evaluación (CU-19) ───────────────────────────────────────
  async addCriterio(vacanteId: string, dto: CreateCriterioDto, usuarioId: string) {
    await this.findOne(vacanteId);

    const criterio = await this.prisma.criterioVacante.create({
      data: {
        vacanteId,
        tipo: dto.tipo,
        valorEsperado: dto.valorEsperado,
        peso: dto.peso ?? 1.0,
      },
    });

    await this.auditService.log({
      usuarioId,
      accion: 'AGREGAR_CRITERIO_VACANTE',
      entidadAfectada: 'CriterioVacante',
      entidadId: criterio.id,
      detalle: { vacanteId, tipo: dto.tipo },
    });

    return criterio;
  }

  async removeCriterio(criterioId: string, usuarioId: string) {
    const criterio = await this.prisma.criterioVacante.findUnique({
      where: { id: criterioId },
    });
    if (!criterio) throw new NotFoundException('Criterio no encontrado');

    await this.prisma.criterioVacante.delete({ where: { id: criterioId } });

    await this.auditService.log({
      usuarioId,
      accion: 'ELIMINAR_CRITERIO_VACANTE',
      entidadAfectada: 'CriterioVacante',
      entidadId: criterioId,
    });

    return { message: 'Criterio eliminado' };
  }
}
