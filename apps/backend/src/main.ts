import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  });
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // ─── Seguridad ───────────────────────────────────────────────
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const corsOrigins = configService
    .get<string>('CORS_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // ─── Validación global ────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,        // strip propiedades no declaradas en DTO
      forbidNonWhitelisted: true,
      transform: true,        // transforma tipos (e.g. string "1" → number)
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ─── Prefijo global de API ────────────────────────────────────
  app.setGlobalPrefix('api', { exclude: ['/'] });

  // ─── Swagger ─────────────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Sistema RRHH — Molinos del Higuamo')
      .setDescription(
        'API REST para la automatización de procesos de Recursos Humanos. ' +
          'Cubre reclutamiento, capacitación, inducción, evaluaciones y análisis inteligente de candidatos.',
      )
      .setVersion('1.0.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'JWT',
      )
      .addTag('Auth', 'Autenticación y sesiones')
      .addTag('Usuarios', 'Gestión de usuarios del sistema')
      .addTag('Candidatos', 'Perfiles de candidatos')
      .addTag('Vacantes', 'Gestión de vacantes')
      .addTag('Postulaciones', 'Aplicaciones a vacantes')
      .addTag('Documentos', 'Carga y gestión de documentos')
      .addTag('Análisis IA', 'Análisis inteligente de CVs')
      .addTag('Cursos', 'Capacitación e inducción')
      .addTag('Evaluaciones', 'Exámenes y evaluaciones')
      .addTag('Notificaciones', 'Notificaciones in-app')
      .addTag('Reportes', 'Estadísticas y exportaciones')
      .addTag('Organización', 'Fábricas, departamentos y puestos')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });

    Logger.log(`Swagger disponible en: http://localhost:${port}/api/docs`, 'Bootstrap');
  }

  await app.listen(port);
  Logger.log(
    `🚀 Servidor iniciado en: http://localhost:${port}/api`,
    'Bootstrap',
  );
}

bootstrap();
