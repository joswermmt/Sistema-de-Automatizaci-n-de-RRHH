import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CursosService } from './cursos.service';
import {
  CreateCursoDto, UpdateCursoDto, CreateMaterialDto, InscribirCursoDto, ActualizarProgresoDto,
} from './dto/curso.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

@ApiTags('Cursos')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('cursos')
export class CursosController {
  constructor(private readonly cursosService: CursosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar cursos activos' })
  findAll(@Query('tipo') tipo?: string) {
    return this.cursosService.findAll(tipo);
  }

  @Get('mis-inscripciones')
  @ApiOperation({ summary: 'Ver mis cursos asignados' })
  async getMisInscripciones(@CurrentUser() user: JwtPayload) {
    // Buscar si es candidato o empleado
    const [candidato, empleado] = await Promise.all([
      user.candidatoId ? Promise.resolve({ id: user.candidatoId }) : Promise.resolve(null),
      Promise.resolve(null), // Empleado se puede resolver con tabla adicional
    ]);
    return this.cursosService.getMisInscripciones(candidato?.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de curso' })
  findOne(@Param('id') id: string) {
    return this.cursosService.findOne(id);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post()
  @ApiOperation({ summary: 'Crear curso (Admin)' })
  create(@Body() dto: CreateCursoDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.create(dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar curso (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateCursoDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.update(id, dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post(':id/materiales')
  @ApiOperation({ summary: 'Agregar material a curso (Admin)' })
  addMaterial(@Param('id') id: string, @Body() dto: CreateMaterialDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.addMaterial(id, dto, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Delete('materiales/:materialId')
  @ApiOperation({ summary: 'Eliminar material de curso (Admin)' })
  removeMaterial(@Param('materialId') materialId: string, @CurrentUser() user: JwtPayload) {
    return this.cursosService.removeMaterial(materialId, user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post(':id/inscripciones')
  @ApiOperation({ summary: 'Inscribir candidato/empleado a curso (Admin)' })
  inscribir(@Param('id') id: string, @Body() dto: InscribirCursoDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.inscribir(id, dto, user.sub);
  }

  @Patch('inscripciones/:inscripcionId/progreso')
  @ApiOperation({ summary: 'Actualizar progreso de material' })
  actualizarProgreso(
    @Param('inscripcionId') inscripcionId: string,
    @Body() dto: ActualizarProgresoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cursosService.actualizarProgreso(inscripcionId, dto, user.sub);
  }
}
