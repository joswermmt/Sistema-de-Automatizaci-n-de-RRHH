import {
  Controller, Get, Post, Patch, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EvaluacionesService } from './evaluaciones.service';
import {
  CreateEvaluacionDto, UpdateEvaluacionDto, CreatePreguntaDto,
  ResponderPreguntaDto, FinalizarIntentoDto,
} from './dto/evaluacion.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

@ApiTags('Evaluaciones')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('evaluaciones')
export class EvaluacionesController {
  constructor(private readonly evaluacionesService: EvaluacionesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar evaluaciones' })
  findAll() {
    return this.evaluacionesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver evaluación (sin respuestas correctas)' })
  findOne(@Param('id') id: string) {
    return this.evaluacionesService.findOne(id);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get(':id/admin')
  @ApiOperation({ summary: 'Ver evaluación con respuestas correctas (Admin)' })
  findOneAdmin(@Param('id') id: string) {
    return this.evaluacionesService.findOneWithRespuestas(id);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post()
  @ApiOperation({ summary: 'Crear evaluación (Admin)' })
  create(@Body() dto: CreateEvaluacionDto, @CurrentUser() user: JwtPayload) {
    return this.evaluacionesService.create(dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar evaluación (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateEvaluacionDto, @CurrentUser() user: JwtPayload) {
    return this.evaluacionesService.update(id, dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post(':id/preguntas')
  @ApiOperation({ summary: 'Agregar pregunta con opciones (Admin)' })
  addPregunta(@Param('id') id: string, @Body() dto: CreatePreguntaDto, @CurrentUser() user: JwtPayload) {
    return this.evaluacionesService.addPregunta(id, dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Delete('preguntas/:preguntaId')
  @ApiOperation({ summary: 'Eliminar pregunta (Admin)' })
  removePregunta(@Param('preguntaId') preguntaId: string) {
    return this.evaluacionesService.removePregunta(preguntaId);
  }

  // ── Motor de examen ────────────────────────────────────────────────────────

  @Post(':id/intentos')
  @ApiOperation({ summary: 'Iniciar intento de evaluación (CU-04)' })
  iniciarIntento(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.evaluacionesService.iniciarIntento(id, user.candidatoId);
  }

  @Post('intentos/:intentoId/responder')
  @ApiOperation({ summary: 'Registrar respuesta a pregunta' })
  responderPregunta(
    @Param('intentoId') intentoId: string,
    @Body() dto: ResponderPreguntaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.evaluacionesService.responderPregunta(intentoId, dto, user.sub);
  }

  @Post('intentos/:intentoId/finalizar')
  @ApiOperation({
    summary: 'Finalizar intento — corrección automática server-side (CU-04, RNF-10)',
  })
  finalizarIntento(
    @Param('intentoId') intentoId: string,
    @Body() dto: FinalizarIntentoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.evaluacionesService.finalizarIntento(intentoId, dto, user.candidatoId);
  }

  @Get('intentos/:intentoId/resultado')
  @ApiOperation({ summary: 'Ver resultado de intento finalizado (CU-05)' })
  getResultado(@Param('intentoId') intentoId: string) {
    return this.evaluacionesService.getResultado(intentoId);
  }

  @Get('intentos/mios')
  @ApiOperation({ summary: 'Ver mis intentos de evaluación' })
  getMisIntentos(@CurrentUser() user: JwtPayload) {
    return this.evaluacionesService.getMisIntentos(user.candidatoId);
  }
}
