import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CrearNotificacionDto {
  usuarioId: string;
  titulo: string;
  mensaje: string;
  tipo?: string;
  enlace?: string;
}

@Injectable()
export class NotificacionesService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(dto: CrearNotificacionDto) {
    return this.prisma.notificacion.create({
      data: {
        usuarioId: dto.usuarioId,
        titulo: dto.titulo,
        mensaje: dto.mensaje,
        tipo: dto.tipo ?? 'info',
        enlace: dto.enlace,
      },
    });
  }

  async broadcast(usuarioIds: string[], titulo: string, mensaje: string, tipo = 'info') {
    await this.prisma.notificacion.createMany({
      data: usuarioIds.map((uid) => ({ usuarioId: uid, titulo, mensaje, tipo })),
    });
    return { enviadas: usuarioIds.length };
  }

  async findMias(usuarioId: string) {
    return this.prisma.notificacion.findMany({
      where: { usuarioId },
      orderBy: { fechaEnvio: 'desc' },
      take: 50,
    });
  }

  async marcarLeida(id: string, usuarioId: string) {
    return this.prisma.notificacion.updateMany({
      where: { id, usuarioId },
      data: { leido: true },
    });
  }

  async marcarTodasLeidas(usuarioId: string) {
    return this.prisma.notificacion.updateMany({
      where: { usuarioId, leido: false },
      data: { leido: true },
    });
  }

  async countNoLeidas(usuarioId: string): Promise<number> {
    return this.prisma.notificacion.count({
      where: { usuarioId, leido: false },
    });
  }
}
