import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditLogData {
  usuarioId?: string;
  accion: string;
  entidadAfectada?: string;
  entidadId?: string;
  detalle?: Record<string, unknown> | string;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(data: AuditLogData): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          usuarioId: data.usuarioId,
          accion: data.accion,
          entidadAfectada: data.entidadAfectada,
          entidadId: data.entidadId,
          detalle:
            typeof data.detalle === 'object'
              ? JSON.stringify(data.detalle)
              : data.detalle,
          ip: data.ip,
          userAgent: data.userAgent,
        },
      });
    } catch {
      // No lanzar error si el audit falla — no queremos interrumpir el flujo principal
    }
  }
}
