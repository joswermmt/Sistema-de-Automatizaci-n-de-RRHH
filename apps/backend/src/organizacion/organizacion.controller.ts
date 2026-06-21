import {
  Controller, Get, Post, Patch, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

class CreateFabricaDto {
  @ApiProperty() @IsString() @MinLength(2) nombre: string;
  @ApiPropertyOptional() @IsOptional() @IsString() direccion?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() telefono?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() correo?: string;
}

class CreateDepartamentoDto {
  @ApiProperty() @IsString() fabricaId: string;
  @ApiProperty() @IsString() @MinLength(2) nombre: string;
  @ApiPropertyOptional() @IsOptional() @IsString() descripcion?: string;
}

class CreatePuestoDto {
  @ApiProperty() @IsString() departamentoId: string;
  @ApiProperty() @IsString() @MinLength(2) nombrePuesto: string;
  @ApiPropertyOptional() @IsOptional() @IsString() descripcion?: string;
  @ApiPropertyOptional() @IsOptional() salarioBase?: number;
}

@ApiTags('Organización')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('organizacion')
export class OrganizacionController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // ── Fábricas ───────────────────────────────────────────────────────────────
  @Get('fabricas')
  @ApiOperation({ summary: 'Listar fábricas' })
  findFabricas() {
    return this.prisma.fabrica.findMany({ include: { departamentos: true } });
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post('fabricas')
  @ApiOperation({ summary: 'Crear fábrica (Admin)' })
  createFabrica(@Body() dto: CreateFabricaDto, @CurrentUser() user: JwtPayload) {
    return this.prisma.fabrica.create({ data: dto });
  }

  // ── Departamentos ──────────────────────────────────────────────────────────
  @Get('departamentos')
  @ApiOperation({ summary: 'Listar departamentos' })
  findDepartamentos() {
    return this.prisma.departamento.findMany({
      include: { fabrica: { select: { nombre: true } }, puestos: true },
    });
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post('departamentos')
  @ApiOperation({ summary: 'Crear departamento (Admin)' })
  createDepartamento(@Body() dto: CreateDepartamentoDto) {
    return this.prisma.departamento.create({ data: dto });
  }

  // ── Puestos ────────────────────────────────────────────────────────────────
  @Get('puestos')
  @ApiOperation({ summary: 'Listar puestos' })
  findPuestos() {
    return this.prisma.puesto.findMany({
      include: { departamento: { select: { nombre: true } } },
    });
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post('puestos')
  @ApiOperation({ summary: 'Crear puesto (Admin)' })
  createPuesto(@Body() dto: CreatePuestoDto) {
    return this.prisma.puesto.create({ data: dto });
  }

  // ── Empleados ──────────────────────────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get('empleados')
  @ApiOperation({ summary: 'Listar empleados (Admin)' })
  findEmpleados() {
    return this.prisma.empleado.findMany({
      include: {
        departamento: { select: { nombre: true } },
        puesto: { select: { nombrePuesto: true } },
      },
    });
  }

  // ── AuditLog (Soporte Técnico) ─────────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.SOPORTE_TECNICO)
  @Get('audit-logs')
  @ApiOperation({ summary: 'Consultar logs de auditoría (Admin/Soporte)' })
  getAuditLogs() {
    return this.prisma.auditLog.findMany({
      include: {
        usuario: { select: { nombre: true, apellido: true, correo: true } },
      },
      orderBy: { fecha: 'desc' },
      take: 200,
    });
  }
}
