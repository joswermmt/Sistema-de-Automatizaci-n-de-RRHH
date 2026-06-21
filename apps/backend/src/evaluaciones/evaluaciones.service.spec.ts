import { Test, TestingModule } from '@nestjs/testing';
import { EvaluacionesService } from './evaluaciones.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('EvaluacionesService', () => {
  let service: EvaluacionesService;
  let prisma: PrismaService;
  let notificaciones: NotificacionesService;

  const mockPrismaService = {
    evaluacion: {
      findUnique: jest.fn(),
    },
    pregunta: {
      create: jest.fn(),
      delete: jest.fn(),
    },
    intentoEvaluacion: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    respuestaIntento: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    candidato: {
      findUnique: jest.fn(),
    },
  };

  const mockAuditService = {
    log: jest.fn().mockResolvedValue(null),
  };

  const mockNotificacionesService = {
    crear: jest.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluacionesService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: NotificacionesService, useValue: mockNotificacionesService },
      ],
    }).compile();

    service = module.get<EvaluacionesService>(EvaluacionesService);
    prisma = module.get<PrismaService>(PrismaService);
    notificaciones = module.get<NotificacionesService>(NotificacionesService);

    jest.clearAllMocks();
  });

  describe('finalizarIntento', () => {
    const mockPreguntas = [
      {
        id: 'p1',
        puntaje: 10,
        opciones: [
          { id: 'op1', esCorrecta: true },
          { id: 'op2', esCorrecta: false },
        ],
      },
      {
        id: 'p2',
        puntaje: 10,
        opciones: [
          { id: 'op3', esCorrecta: true },
          { id: 'op4', esCorrecta: false },
        ],
      },
    ];

    const mockIntento = {
      id: 'intento-1',
      estado: 'en_progreso',
      evaluacion: {
        titulo: 'Examen de Prueba',
        puntuacionMinimaAprobacion: 70,
        preguntas: mockPreguntas,
      },
      respuestas: [],
    };

    it('debería calificar como Aprobado si supera la puntuación mínima + 10', async () => {
      // 100% (20/20)
      const mockRespuestas = [
        { id: 'r1', preguntaId: 'p1', opcionSeleccionadaId: 'op1', opcionSeleccionada: { id: 'op1', esCorrecta: true } },
        { id: 'r2', preguntaId: 'p2', opcionSeleccionadaId: 'op3', opcionSeleccionada: { id: 'op3', esCorrecta: true } },
      ];

      mockPrismaService.intentoEvaluacion.findUnique.mockResolvedValue(mockIntento);
      mockPrismaService.respuestaIntento.findMany.mockResolvedValue(mockRespuestas);
      mockPrismaService.intentoEvaluacion.update.mockResolvedValue({ ...mockIntento, estado: 'Aprobado' });
      mockPrismaService.candidato.findUnique.mockResolvedValue({ usuarioId: 'user-1' });

      const result = await service.finalizarIntento('intento-1', { respuestas: [] }, 'cand-1');

      expect(result.porcentaje).toBe(100);
      expect(result.estado).toBe('Aprobado');
      expect(mockNotificacionesService.crear).toHaveBeenCalledWith(expect.objectContaining({
        tipo: 'exito',
        usuarioId: 'user-1',
      }));
    });

    it('debería calificar como RequiereRevision si el porcentaje está a menos de 10 puntos por debajo del umbral', async () => {
      // Umbral = 70. 60% (12/20) -> 60% está en [60%, 69%]
      const mockPreguntasRevision = [
        { id: 'p1', puntaje: 10, opciones: [{ id: 'op1', esCorrecta: true }, { id: 'op2', esCorrecta: false }] },
        { id: 'p2', puntaje: 10, opciones: [{ id: 'op3', esCorrecta: true }, { id: 'op4', esCorrecta: false }] },
        { id: 'p3', puntaje: 10, opciones: [{ id: 'op5', esCorrecta: true }, { id: 'op6', esCorrecta: false }] },
        { id: 'p4', puntaje: 10, opciones: [{ id: 'op7', esCorrecta: true }, { id: 'op8', esCorrecta: false }] },
        { id: 'p5', puntaje: 10, opciones: [{ id: 'op9', esCorrecta: true }, { id: 'op10', esCorrecta: false }] },
      ];
      
      const mockIntentoRevision = {
        ...mockIntento,
        evaluacion: {
          ...mockIntento.evaluacion,
          preguntas: mockPreguntasRevision,
        }
      };

      // 3 correctas, 2 incorrectas -> 30/50 = 60%
      const mockRespuestas = [
        { id: 'r1', preguntaId: 'p1', opcionSeleccionadaId: 'op1', opcionSeleccionada: { id: 'op1', esCorrecta: true } },
        { id: 'r2', preguntaId: 'p2', opcionSeleccionadaId: 'op3', opcionSeleccionada: { id: 'op3', esCorrecta: true } },
        { id: 'r3', preguntaId: 'p3', opcionSeleccionadaId: 'op5', opcionSeleccionada: { id: 'op5', esCorrecta: true } },
        { id: 'r4', preguntaId: 'p4', opcionSeleccionadaId: 'op8', opcionSeleccionada: { id: 'op8', esCorrecta: false } },
        { id: 'r5', preguntaId: 'p5', opcionSeleccionadaId: 'op10', opcionSeleccionada: { id: 'op10', esCorrecta: false } },
      ];

      mockPrismaService.intentoEvaluacion.findUnique.mockResolvedValue(mockIntentoRevision);
      mockPrismaService.respuestaIntento.findMany.mockResolvedValue(mockRespuestas);
      mockPrismaService.intentoEvaluacion.update.mockResolvedValue({ ...mockIntentoRevision, estado: 'RequiereRevision' });
      mockPrismaService.candidato.findUnique.mockResolvedValue({ usuarioId: 'user-1' });

      const result = await service.finalizarIntento('intento-1', { respuestas: [] }, 'cand-1');

      expect(result.porcentaje).toBe(60);
      expect(result.estado).toBe('RequiereRevision');
      expect(mockNotificacionesService.crear).toHaveBeenCalledWith(expect.objectContaining({
        tipo: 'advertencia',
      }));
    });

    it('debería calificar como Reprobado si el porcentaje está a más de 10 puntos por debajo del umbral', async () => {
      // 0% (0/20) -> Reprobado
      const mockRespuestas = [
        { id: 'r1', preguntaId: 'p1', opcionSeleccionadaId: 'op2', opcionSeleccionada: { id: 'op2', esCorrecta: false } },
        { id: 'r2', preguntaId: 'p2', opcionSeleccionadaId: 'op4', opcionSeleccionada: { id: 'op4', esCorrecta: false } },
      ];

      mockPrismaService.intentoEvaluacion.findUnique.mockResolvedValue(mockIntento);
      mockPrismaService.respuestaIntento.findMany.mockResolvedValue(mockRespuestas);
      mockPrismaService.intentoEvaluacion.update.mockResolvedValue({ ...mockIntento, estado: 'Reprobado' });
      mockPrismaService.candidato.findUnique.mockResolvedValue({ usuarioId: 'user-1' });

      const result = await service.finalizarIntento('intento-1', { respuestas: [] }, 'cand-1');

      expect(result.porcentaje).toBe(0);
      expect(result.estado).toBe('Reprobado');
      expect(mockNotificacionesService.crear).toHaveBeenCalledWith(expect.objectContaining({
        tipo: 'error',
      }));
    });

    it('debería lanzar BadRequestException si el intento ya está finalizado', async () => {
      mockPrismaService.intentoEvaluacion.findUnique.mockResolvedValue({
        id: 'intento-1',
        estado: 'Aprobado',
      });

      await expect(service.finalizarIntento('intento-1', { respuestas: [] }, 'cand-1'))
        .rejects.toThrow(BadRequestException);
    });

    it('debería lanzar NotFoundException si el intento no existe', async () => {
      mockPrismaService.intentoEvaluacion.findUnique.mockResolvedValue(null);

      await expect(service.finalizarIntento('intento-xxx', { respuestas: [] }, 'cand-1'))
        .rejects.toThrow(NotFoundException);
    });
  });
});
