import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll() {
    return this.prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        apellido: true,
        correo: true,
        estado: true,
        fechaCreacion: true,
        ultimoLogin: true,
        rol: { select: { id: true, nombre: true } },
      },
      orderBy: { fechaCreacion: 'desc' },
    });
  }

  async findOne(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        correo: true,
        estado: true,
        fechaCreacion: true,
        ultimoLogin: true,
        rol: { select: { id: true, nombre: true } },
        candidato: true,
      },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  async create(dto: CreateUsuarioDto, adminId: string) {
    const existing = await this.prisma.usuario.findUnique({
      where: { correo: dto.correo },
    });
    if (existing) throw new ConflictException('El correo ya está en uso');

    const rol = await this.prisma.rol.findUnique({ where: { nombre: dto.rol } });
    if (!rol) throw new NotFoundException(`Rol '${dto.rol}' no encontrado`);

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const usuario = await this.prisma.usuario.create({
      data: {
        nombre: dto.nombre,
        apellido: dto.apellido,
        correo: dto.correo,
        passwordHash,
        rolId: rol.id,
      },
      include: { rol: true },
    });

    // Si es Candidato, crear perfil automáticamente
    if (dto.rol === 'Candidato') {
      await this.prisma.candidato.create({
        data: {
          usuarioId: usuario.id,
          nombres: dto.nombre,
          apellidos: dto.apellido,
          correo: dto.correo,
        },
      });
    }

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'CREAR_USUARIO',
      entidadAfectada: 'Usuario',
      entidadId: usuario.id,
      detalle: { correo: dto.correo, rol: dto.rol },
    });

    const { passwordHash: _ph, ...result } = usuario as typeof usuario & { passwordHash: string };
    return result;
  }

  async update(id: string, dto: UpdateUsuarioDto, adminId: string) {
    await this.findOne(id);

    const updateData: Record<string, unknown> = {};

    if (dto.nombre) updateData.nombre = dto.nombre;
    if (dto.apellido) updateData.apellido = dto.apellido;
    if (dto.correo) {
      const exists = await this.prisma.usuario.findFirst({
        where: { correo: dto.correo, NOT: { id } },
      });
      if (exists) throw new ConflictException('El correo ya está en uso');
      updateData.correo = dto.correo;
    }
    if (dto.password) {
      updateData.passwordHash = await bcrypt.hash(dto.password, 12);
    }
    if (dto.rol) {
      const rol = await this.prisma.rol.findUnique({ where: { nombre: dto.rol } });
      if (!rol) throw new NotFoundException(`Rol '${dto.rol}' no encontrado`);
      updateData.rolId = rol.id;
    }
    if (dto.estado) updateData.estado = dto.estado;

    const updated = await this.prisma.usuario.update({
      where: { id },
      data: updateData,
      include: { rol: true },
    });

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'ACTUALIZAR_USUARIO',
      entidadAfectada: 'Usuario',
      entidadId: id,
      detalle: { cambios: Object.keys(updateData) },
    });

    return updated;
  }

  async remove(id: string, adminId: string) {
    await this.findOne(id);

    if (id === adminId) {
      throw new ForbiddenException('No puede eliminar su propia cuenta');
    }

    // Desactivar en lugar de eliminar físicamente
    await this.prisma.usuario.update({
      where: { id },
      data: { estado: 'inactivo' },
    });

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'DESACTIVAR_USUARIO',
      entidadAfectada: 'Usuario',
      entidadId: id,
    });

    return { message: 'Usuario desactivado correctamente' };
  }
}
