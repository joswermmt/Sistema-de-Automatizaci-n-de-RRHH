import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import {
  CreateEvaluacionDto,
  UpdateEvaluacionDto,
  CreatePreguntaDto,
  ResponderPreguntaDto,
  FinalizarIntentoDto,
} from './dto/evaluacion.dto';

@Injectable()
export class EvaluacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificacionesService: NotificacionesService,
  ) {}

  // ── CRUD Evaluaciones ──────────────────────────────────────────────────────
  async findAll() {
    return this.prisma.evaluacion.findMany({
      where: { estado: 'activo' },
      include: {
        curso: { select: { nombre: true } },
        vacante: { select: { titulo: true } },
        _count: { select: { preguntas: true, intentos: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const evaluacion = await this.prisma.evaluacion.findUnique({
      where: { id },
      include: {
        preguntas: {
          include: {
            // NOTA: Solo devolver opciones SIN esCorrecta para no filtrar
            // las correctas al candidato antes de finalizar
            opciones: { select: { id: true, texto: true, orden: true } },
          },
          orderBy: { orden: 'asc' },
        },
      },
    });
    if (!evaluacion) throw new NotFoundException('Evaluación no encontrada');
    return evaluacion;
  }

  async findOneWithRespuestas(id: string) {
    // Versión admin con respuestas correctas incluidas
    return this.prisma.evaluacion.findUnique({
      where: { id },
      include: {
        preguntas: {
          include: { opciones: { orderBy: { orden: 'asc' } } },
          orderBy: { orden: 'asc' },
        },
      },
    });
  }

  async create(dto: CreateEvaluacionDto, adminId: string) {
    const evaluacion = await this.prisma.evaluacion.create({
      data: {
        titulo: dto.titulo,
        descripcion: dto.descripcion,
        puntuacionMinimaAprobacion: dto.puntuacionMinimaAprobacion ?? 70,
        tiempoLimiteMinutos: dto.tiempoLimiteMinutos,
        cursoId: dto.cursoId,
        vacanteId: dto.vacanteId,
      },
    });

    await this.auditService.log({
      usuarioId: adminId,
      accion: 'CREAR_EVALUACION',
      entidadAfectada: 'Evaluacion',
      entidadId: evaluacion.id,
      detalle: { titulo: dto.titulo },
    });

    return evaluacion;
  }

  async update(id: string, dto: UpdateEvaluacionDto, adminId: string) {
    await this.findOne(id);
    const updated = await this.prisma.evaluacion.update({ where: { id }, data: dto });
    return updated;
  }

  // ── Banco de preguntas ─────────────────────────────────────────────────────
  async addPregunta(evaluacionId: string, dto: CreatePreguntaDto, adminId: string) {
    await this.findOne(evaluacionId);

    // Validar que al menos una opción esté marcada como correcta
    const tieneCorrecta = dto.opciones.some((o) => o.esCorrecta);
    if (!tieneCorrecta) {
      throw new BadRequestException('Debe marcar al menos una opción como correcta');
    }

    const pregunta = await this.prisma.pregunta.create({
      data: {
        evaluacionId,
        enunciado: dto.enunciado,
        tipo: dto.tipo,
        puntaje: dto.puntaje ?? 1,
        orden: dto.orden ?? 0,
        opciones: {
          create: dto.opciones.map((o, i) => ({
            texto: o.texto,
            esCorrecta: o.esCorrecta,
            orden: o.orden ?? i,
          })),
        },
      },
      include: { opciones: true },
    });

    return pregunta;
  }

  async removePregunta(preguntaId: string) {
    await this.prisma.pregunta.delete({ where: { id: preguntaId } });
    return { message: 'Pregunta eliminada' };
  }

  // ── Motor de examen ────────────────────────────────────────────────────────

  async iniciarIntento(evaluacionId: string, candidatoId?: string, empleadoId?: string) {
    const evaluacion = await this.findOne(evaluacionId);

    if (evaluacion.preguntas.length === 0) {
      throw new BadRequestException('Esta evaluación no tiene preguntas configuradas');
    }

    const intento = await this.prisma.intentoEvaluacion.create({
      data: {
        evaluacionId,
        candidatoId,
        empleadoId,
      },
      include: {
        evaluacion: {
          include: {
            preguntas: {
              include: {
                // NO incluir esCorrecta aquí — solo el examinando ve las opciones sin marcador
                opciones: { select: { id: true, texto: true, orden: true } },
              },
              orderBy: { orden: 'asc' },
            },
          },
        },
      },
    });

    return intento;
  }

  async responderPregunta(
    intentoId: string,
    dto: ResponderPreguntaDto,
    userId: string,
  ) {
    const intento = await this.prisma.intentoEvaluacion.findUnique({
      where: { id: intentoId },
      select: { id: true, estado: true, candidatoId: true, empleadoId: true },
    });
    if (!intento) throw new NotFoundException('Intento no encontrado');
    if (intento.estado !== 'en_progreso') {
      throw new BadRequestException('Este intento ya fue finalizado');
    }

    // Verificar que la opción pertenece a la pregunta
    const opcion = await this.prisma.opcionPregunta.findUnique({
      where: { id: dto.opcionSeleccionadaId },
      include: { pregunta: true },
    });
    if (!opcion || opcion.pregunta.id !== dto.preguntaId) {
      throw new BadRequestException('Opción no válida para esta pregunta');
    }

    // Guardar o actualizar respuesta (upsert para permitir cambios antes de finalizar)
    await this.prisma.respuestaIntento.upsert({
      where: { intentoId_preguntaId: { intentoId, preguntaId: dto.preguntaId } },
      create: {
        intentoId,
        preguntaId: dto.preguntaId,
        opcionSeleccionadaId: dto.opcionSeleccionadaId,
        // Solo verificar corrección al finalizar para evitar filtración de info
        esCorrecta: false,
      },
      update: {
        opcionSeleccionadaId: dto.opcionSeleccionadaId,
        esCorrecta: false,
      },
    });

    return { message: 'Respuesta registrada' };
  }

  // ── CORRECCIÓN SERVER-SIDE (RNF-10: resultado inmediato) ──────────────────
  async finalizarIntento(
    intentoId: string,
    dto: FinalizarIntentoDto,
    candidatoId?: string,
    empleadoId?: string,
  ) {
    const intento = await this.prisma.intentoEvaluacion.findUnique({
      where: { id: intentoId },
      include: {
        evaluacion: {
          include: {
            preguntas: { include: { opciones: true } },
          },
        },
        respuestas: true,
      },
    });

    if (!intento) throw new NotFoundException('Intento no encontrado');
    if (intento.estado !== 'en_progreso') {
      throw new BadRequestException('Este intento ya fue finalizado');
    }

    // Si hay respuestas en el body, guardarlas primero
    if (dto.respuestas && dto.respuestas.length > 0) {
      for (const r of dto.respuestas) {
        const opcion = await this.prisma.opcionPregunta.findUnique({
          where: { id: r.opcionSeleccionadaId },
        });
        if (opcion) {
          await this.prisma.respuestaIntento.upsert({
            where: { intentoId_preguntaId: { intentoId, preguntaId: r.preguntaId } },
            create: {
              intentoId,
              preguntaId: r.preguntaId,
              opcionSeleccionadaId: r.opcionSeleccionadaId,
              esCorrecta: false,
            },
            update: {
              opcionSeleccionadaId: r.opcionSeleccionadaId,
            },
          });
        }
      }
    }

    // ── CORRECCIÓN: leer opciones correctas de la BD ───────────────────────
    const todasRespuestas = await this.prisma.respuestaIntento.findMany({
      where: { intentoId },
      include: { opcionSeleccionada: true },
    });

    let puntuacionObtenida = 0;
    let puntuacionMaxima = 0;

    const preguntasMap = new Map(
      intento.evaluacion.preguntas.map((p) => [p.id, p]),
    );

    // Actualizar esCorrecta en cada respuesta
    for (const respuesta of todasRespuestas) {
      const pregunta = preguntasMap.get(respuesta.preguntaId);
      if (!pregunta) continue;

      const esCorrecta = respuesta.opcionSeleccionada.esCorrecta ?? false;
      puntuacionMaxima += pregunta.puntaje;
      if (esCorrecta) puntuacionObtenida += pregunta.puntaje;

      await this.prisma.respuestaIntento.update({
        where: { id: respuesta.id },
        data: { esCorrecta },
      });
    }

    // Sumar puntos de preguntas NO respondidas (0 por omisión)
    for (const pregunta of intento.evaluacion.preguntas) {
      const respondida = todasRespuestas.some((r) => r.preguntaId === pregunta.id);
      if (!respondida) puntuacionMaxima += pregunta.puntaje;
    }

    const porcentaje = puntuacionMaxima > 0
      ? (puntuacionObtenida / puntuacionMaxima) * 100
      : 0;

    const umbral = intento.evaluacion.puntuacionMinimaAprobacion;
    let estadoFinal: string;
    if (porcentaje >= umbral + 10) {
      estadoFinal = 'Aprobado';
    } else if (porcentaje >= umbral) {
      estadoFinal = 'Aprobado';
    } else if (porcentaje >= umbral - 10) {
      estadoFinal = 'RequiereRevision';
    } else {
      estadoFinal = 'Reprobado';
    }

    const updated = await this.prisma.intentoEvaluacion.update({
      where: { id: intentoId },
      data: {
        fechaEnvio: new Date(),
        puntuacionObtenida,
        puntuacionMaxima,
        porcentaje,
        estado: estadoFinal,
      },
    });

    // Notificar resultado al usuario
    if (candidatoId) {
      const candidato = await this.prisma.candidato.findUnique({
        where: { id: candidatoId },
        select: { usuarioId: true },
      });
      if (candidato) {
        await this.notificacionesService.crear({
          usuarioId: candidato.usuarioId,
          titulo: `Resultado de evaluación`,
          mensaje: `Has obtenido ${porcentaje.toFixed(1)}% en la evaluación. Estado: ${estadoFinal}.`,
          tipo: estadoFinal === 'Aprobado' ? 'exito' : estadoFinal === 'RequiereRevision' ? 'advertencia' : 'error',
        });
      }
    }

    return {
      intentoId,
      puntuacionObtenida,
      puntuacionMaxima,
      porcentaje: parseFloat(porcentaje.toFixed(2)),
      estado: estadoFinal,
      umbralAprobacion: umbral,
    };
  }

  async getResultado(intentoId: string) {
    const intento = await this.prisma.intentoEvaluacion.findUnique({
      where: { id: intentoId },
      include: {
        evaluacion: { select: { titulo: true, puntuacionMinimaAprobacion: true } },
        respuestas: {
          include: {
            pregunta: { select: { enunciado: true, puntaje: true } },
            opcionSeleccionada: { select: { texto: true, esCorrecta: true } },
          },
        },
      },
    });
    if (!intento) throw new NotFoundException('Intento no encontrado');
    if (intento.estado === 'en_progreso') {
      throw new BadRequestException('El intento aún no ha sido finalizado');
    }
    return intento;
  }

  async getMisIntentos(candidatoId?: string, empleadoId?: string) {
    return this.prisma.intentoEvaluacion.findMany({
      where: {
        ...(candidatoId && { candidatoId }),
        ...(empleadoId && { empleadoId }),
      },
      include: {
        evaluacion: { select: { titulo: true } },
      },
      orderBy: { fechaInicio: 'desc' },
    });
  }
}
