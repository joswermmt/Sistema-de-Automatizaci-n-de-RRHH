import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PostulacionesService } from './postulaciones.service';
import { UpdatePostulacionEstadoDto } from './dto/postulacion.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

@ApiTags('Postulaciones')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class PostulacionesController {
  constructor(private readonly postulacionesService: PostulacionesService) {}

  // ── Candidato aplica a vacante ─────────────────────────────────────────────
  @Roles(ROL_NAMES.CANDIDATO)
  @Post('vacantes/:vacanteId/postulaciones')
  @ApiOperation({ summary: 'Aplicar a una vacante (Candidato)' })
  async apply(
    @Param('vacanteId') vacanteId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    if (!user.candidatoId) {
      return { error: 'Perfil de candidato no encontrado' };
    }
    return this.postulacionesService.apply(vacanteId, user.candidatoId, user.sub);
  }

  // ── Admin lista candidatos por vacante (CU-26) ─────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get('vacantes/:vacanteId/postulaciones')
  @ApiOperation({ summary: 'Listar postulaciones de una vacante (Admin)' })
  findByVacante(@Param('vacanteId') vacanteId: string) {
    return this.postulacionesService.findByVacante(vacanteId);
  }

  // ── Admin cambia estado ────────────────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch('postulaciones/:id/estado')
  @ApiOperation({ summary: 'Cambiar estado de postulación (Admin)' })
  updateEstado(
    @Param('id') id: string,
    @Body() dto: UpdatePostulacionEstadoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.postulacionesService.updateEstado(id, dto, user.sub);
  }

  // ── Candidato ve sus postulaciones ────────────────────────────────────────
  @Roles(ROL_NAMES.CANDIDATO)
  @Get('postulaciones/mias')
  @ApiOperation({ summary: 'Ver mis postulaciones (Candidato)' })
  async findMias(@CurrentUser() user: JwtPayload) {
    if (!user.candidatoId) return [];
    return this.postulacionesService.findMias(user.candidatoId);
  }
}
