import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UpdateCandidatoDto } from './dto/candidato.dto';

@Injectable()
export class CandidatosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(search?: string) {
    return this.prisma.candidato.findMany({
      where: search
        ? {
            OR: [
              { nombres: { contains: search, mode: 'insensitive' } },
              { apellidos: { contains: search, mode: 'insensitive' } },
              { correo: { contains: search, mode: 'insensitive' } },
              { cedula: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        usuario: { select: { estado: true, ultimoLogin: true } },
        documentos: { select: { id: true, tipo: true, nombreArchivo: true, fechaCarga: true } },
        postulaciones: {
          select: { id: true, estado: true, fechaPostulacion: true, vacante: { select: { titulo: true } } },
        },
        _count: { select: { postulaciones: true, documentos: true } },
      },
      orderBy: { fechaRegistro: 'desc' },
    });
  }

  async findOne(id: string) {
    const candidato = await this.prisma.candidato.findUnique({
      where: { id },
      include: {
        usuario: { select: { id: true, estado: true, ultimoLogin: true, rol: { select: { nombre: true } } } },
        documentos: true,
        postulaciones: {
          include: {
            vacante: { select: { id: true, titulo: true, estado: true } },
            analisisIA: { select: { id: true, puntuacionCompatibilidad: true, recomendacion: true, estadoJob: true } },
          },
        },
        analisis: { orderBy: { fechaAnalisis: 'desc' }, take: 5 },
      },
    });
    if (!candidato) throw new NotFoundException('Candidato no encontrado');
    return candidato;
  }

  async findByUsuarioId(usuarioId: string) {
    const candidato = await this.prisma.candidato.findUnique({
      where: { usuarioId },
      include: {
        documentos: true,
        postulaciones: {
          include: {
            vacante: { select: { id: true, titulo: true, estado: true, departamento: { select: { nombre: true } } } },
          },
          orderBy: { fechaPostulacion: 'desc' },
        },
        inscripciones: {
          include: { curso: { select: { id: true, nombre: true, tipo: true } } },
          orderBy: { fechaAsignacion: 'desc' },
        },
      },
    });
    if (!candidato) throw new NotFoundException('Perfil de candidato no encontrado');
    return candidato;
  }

  async update(id: string, dto: UpdateCandidatoDto, actorId: string, actorRol: string) {
    const candidato = await this.findOne(id);

    // Un candidato solo puede editar su propio perfil
    if (actorRol === 'Candidato' && candidato.usuarioId !== actorId) {
      throw new ForbiddenException('Solo puede editar su propio perfil');
    }

    const updated = await this.prisma.candidato.update({
      where: { id },
      data: {
        ...dto,
        fechaNacimiento: dto.fechaNacimiento ? new Date(dto.fechaNacimiento) : undefined,
      },
    });

    await this.auditService.log({
      usuarioId: actorId,
      accion: 'ACTUALIZAR_PERFIL_CANDIDATO',
      entidadAfectada: 'Candidato',
      entidadId: id,
      detalle: { campos: Object.keys(dto) },
    });

    return updated;
  }

  async cambiarEstado(id: string, estado: string, adminId: string) {
    await this.findOne(id);

    const updated = await this.prisma.candidato.update({
      where: { id },
      data: { estadoPostulacionGeneral: estado },
    });

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'CAMBIAR_ESTADO_CANDIDATO',
      entidadAfectada: 'Candidato',
      entidadId: id,
      detalle: { nuevoEstado: estado },
    });

    return updated;
  }
}
