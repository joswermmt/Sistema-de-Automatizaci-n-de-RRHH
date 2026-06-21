import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bull';
import { validationSchema } from './config/validation.schema';

// Módulos globales de infraestructura
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.module';
import { NotificacionesModule } from './notificaciones/notificaciones.module';

// Módulos de dominio
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CandidatosModule } from './candidatos/candidatos.module';
import { VacantesModule } from './vacantes/vacantes.module';
import { PostulacionesModule } from './postulaciones/postulaciones.module';
import { IaAnalisisModule } from './ia-analisis/ia-analisis.module';
import { CursosModule } from './cursos/cursos.module';
import { EvaluacionesModule } from './evaluaciones/evaluaciones.module';
import { ReportesModule } from './reportes/reportes.module';
import { OrganizacionModule } from './organizacion/organizacion.module';

// Guards globales
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';

@Module({
  imports: [
    // ── Configuración global ────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema,
      validationOptions: { abortEarly: false },
    }),

    // ── Rate limiting global ────────────────────────────────────────────────
    ThrottlerModule.forRoot([
      {
        ttl: 60000,   // 1 minuto
        limit: 100,   // 100 requests por IP por minuto (endpoints generales)
      },
    ]),

    // ── Bull / Redis (colas) — conexión compartida ─────────────────────────
    BullModule.forRootAsync({
      useFactory: () => ({
        redis: {
          host: process.env.REDIS_HOST ?? 'localhost',
          port: parseInt(process.env.REDIS_PORT ?? '6379'),
          password: process.env.REDIS_PASSWORD || undefined,
        },
      }),
    }),

    // ── Módulos de infraestructura (globales) ──────────────────────────────
    PrismaModule,
    AuditModule,
    NotificacionesModule,

    // ── Módulos de dominio ─────────────────────────────────────────────────
    AuthModule,
    UsuariosModule,
    CandidatosModule,
    VacantesModule,
    PostulacionesModule,
    IaAnalisisModule,
    CursosModule,
    EvaluacionesModule,
    ReportesModule,
    OrganizacionModule,
  ],
  providers: [
    // Guard JWT global — aplica a TODOS los endpoints excepto los marcados con @Public()
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Guard de roles global
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    // Rate limiting global
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
