import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Sistema RRHH E2E Flows', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let candidateToken: string;
  let adminToken: string;
  let candidateUserId: string;
  const testEmail = `test.candidato.e2e.${Date.now()}@molinos.com`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );

    await app.init();
    prisma = app.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    // Limpieza de datos de prueba
    if (candidateUserId) {
      // Eliminar el refresh token asociado
      await prisma.refreshToken.deleteMany({
        where: { usuarioId: candidateUserId },
      });
      // Eliminar el candidato asociado
      await prisma.candidato.deleteMany({
        where: { usuarioId: candidateUserId },
      });
      // Eliminar el usuario
      await prisma.usuario.delete({
        where: { id: candidateUserId },
      });
    }
    await app.close();
  });

  describe('1. Flujo de Autenticación y Registro (CU-01, CU-02)', () => {
    it('Debería registrar un nuevo candidato exitosamente', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          nombre: 'Juan E2E',
          apellido: 'Perez E2E',
          correo: testEmail,
          password: 'Password123!',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('usuario');
      expect(response.body.usuario.correo).toBe(testEmail);
      expect(response.body.usuario.rol).toBe('Candidato');

      candidateUserId = response.body.usuario.id;
      candidateToken = response.body.accessToken;
    });

    it('Debería autenticar al candidato registrado', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          correo: testEmail,
          password: 'Password123!',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.usuario.correo).toBe(testEmail);
    });

    it('Debería autenticar al administrador', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          correo: 'admin@molinos.com',
          password: 'Admin123!',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      adminToken = response.body.accessToken;
    });
  });

  describe('2. Flujo de Autorización y Seguridad (Verificar 403 en endpoints Admin para rol Candidato)', () => {
    it('Debería denegar acceso (403) a un candidato al listar todos los candidatos (Admin Only)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/candidatos')
        .set('Authorization', `Bearer ${candidateToken}`);

      expect(response.status).toBe(403);
    });

    it('Debería permitir acceso (200) a un administrador al listar todos los candidatos', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/candidatos')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('Debería denegar acceso (403) a un candidato al crear una vacante', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/vacantes')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          titulo: 'Puesto E2E Invalido',
          descripcion: 'No deberia crearse',
          habilidadesRequeridas: ['Ninguna'],
        });

      expect(response.status).toBe(403);
    });
  });

  describe('3. Flujo de Auditoría (Verificar AuditLog en acciones críticas)', () => {
    it('Debería verificar que el login del administrador generó un AuditLog en la base de datos', async () => {
      const adminUser = await prisma.usuario.findUnique({
        where: { correo: 'admin@molinos.com' },
      });
      expect(adminUser).not.toBeNull();
      if (!adminUser) return;

      // Buscar logs de auditoría correspondientes al login del administrador
      const logs = await prisma.auditLog.findMany({
        where: {
          usuarioId: adminUser.id,
          accion: 'LOGIN',
        },
        orderBy: {
          fecha: 'desc',
        },
        take: 5,
      });

      expect(logs.length).toBeGreaterThan(0);
    });
  });
});
