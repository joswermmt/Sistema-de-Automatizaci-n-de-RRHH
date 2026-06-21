import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CandidatosService } from './candidatos.service';
import { UpdateCandidatoDto } from './dto/candidato.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

@ApiTags('Candidatos')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('candidatos')
export class CandidatosController {
  constructor(private readonly candidatosService: CandidatosService) {}

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get()
  @ApiOperation({ summary: 'Listar candidatos (Admin)' })
  @ApiQuery({ name: 'search', required: false })
  findAll(@Query('search') search?: string) {
    return this.candidatosService.findAll(search);
  }

  // El candidato puede ver su propio perfil, el Admin puede ver cualquiera
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Get('mi-perfil')
  @ApiOperation({ summary: 'Ver mi perfil de candidato' })
  getMiPerfil(@CurrentUser() user: JwtPayload) {
    return this.candidatosService.findByUsuarioId(user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get(':id')
  @ApiOperation({ summary: 'Ver candidato por ID (Admin)' })
  findOne(@Param('id') id: string) {
    return this.candidatosService.findOne(id);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar perfil de candidato' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCandidatoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.candidatosService.update(id, dto, user.sub, user.rol);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado general del candidato (Admin)' })
  cambiarEstado(
    @Param('id') id: string,
    @Body('estado') estado: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.candidatosService.cambiarEstado(id, estado, user.sub);
  }
}
