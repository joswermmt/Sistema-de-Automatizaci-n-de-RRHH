import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { VacantesService } from './vacantes.service';
import { CreateVacanteDto, UpdateVacanteDto, CreateCriterioDto } from './dto/vacante.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Vacantes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('vacantes')
export class VacantesController {
  constructor(private readonly vacantesService: VacantesService) {}

  // ── Endpoints públicos ────────────────────────────────────────────────────

  @Public()
  @Get('publicas')
  @ApiOperation({ summary: 'Listar vacantes abiertas (público, sin login)' })
  @ApiQuery({ name: 'search', required: false })
  findPublicas(@Query('search') search?: string) {
    return this.vacantesService.findPublicas(search);
  }

  @Public()
  @Get('publicas/:id')
  @ApiOperation({ summary: 'Detalle de vacante pública' })
  findOnePublica(@Param('id') id: string) {
    return this.vacantesService.findOne(id);
  }

  // ── Endpoints protegidos (Admin) ──────────────────────────────────────────

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get()
  @ApiOperation({ summary: 'Listar todas las vacantes (Admin)' })
  @ApiQuery({ name: 'estado', required: false, enum: ['abierta', 'cerrada', 'pausada'] })
  findAll(@Query('estado') estado?: string) {
    return this.vacantesService.findAll(estado);
  }

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get(':id')
  @ApiOperation({ summary: 'Detalle de vacante (Admin)' })
  findOne(@Param('id') id: string) {
    return this.vacantesService.findOne(id);
  }

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post()
  @ApiOperation({ summary: 'Crear vacante (Admin)' })
  create(@Body() dto: CreateVacanteDto, @CurrentUser() user: JwtPayload) {
    return this.vacantesService.create(dto, user.sub);
  }

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar vacante (Admin)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateVacanteDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.vacantesService.update(id, dto, user.sub);
  }

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Delete(':id')
  @ApiOperation({ summary: 'Cerrar vacante (Admin)' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.vacantesService.remove(id, user.sub);
  }

  // ── Criterios IA ──────────────────────────────────────────────────────────

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post(':id/criterios')
  @ApiOperation({ summary: 'Agregar criterio de evaluación a vacante (CU-19)' })
  addCriterio(
    @Param('id') id: string,
    @Body() dto: CreateCriterioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.vacantesService.addCriterio(id, dto, user.sub);
  }

  @ApiBearerAuth('JWT')
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Delete('criterios/:criterioId')
  @ApiOperation({ summary: 'Eliminar criterio de evaluación' })
  removeCriterio(
    @Param('criterioId') criterioId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.vacantesService.removeCriterio(criterioId, user.sub);
  }
}
