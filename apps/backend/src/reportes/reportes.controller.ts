import {
  Controller, Get, Param, Query, Res, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportesService } from './reportes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';

@ApiTags('Reportes')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROL_NAMES.ADMINISTRADOR)
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'KPIs del dashboard de administrador' })
  kpisDashboard() {
    return this.reportesService.kpisDashboard();
  }

  @Get('candidatos')
  @ApiOperation({ summary: 'Reporte de candidatos (RF-23)' })
  @ApiQuery({ name: 'estado', required: false })
  @ApiQuery({ name: 'vacanteId', required: false })
  reporteCandidatos(
    @Query('estado') estado?: string,
    @Query('vacanteId') vacanteId?: string,
  ) {
    return this.reportesService.reporteCandidatos({ estado, vacanteId });
  }

  @Get('capacitaciones')
  @ApiOperation({ summary: 'Reporte de capacitaciones (RF-24)' })
  reporteCapacitaciones() {
    return this.reportesService.reporteCapacitaciones();
  }

  @Get('evaluaciones')
  @ApiOperation({ summary: 'Reporte de evaluaciones (RF-25, RF-26)' })
  reporteEvaluaciones() {
    return this.reportesService.reporteEvaluaciones();
  }

  @Get('seleccion-ia')
  @ApiOperation({ summary: 'Reporte inteligente de selección (CU-22)' })
  @ApiQuery({ name: 'vacanteId', required: false })
  reporteSeleccionIA(@Query('vacanteId') vacanteId?: string) {
    return this.reportesService.reporteSeleccionIA(vacanteId);
  }

  // ── Exportaciones ──────────────────────────────────────────────────────────

  @Get('export/excel/:tipo')
  @ApiOperation({ summary: 'Exportar reporte a Excel (.xlsx)' })
  async exportExcel(
    @Param('tipo') tipo: 'candidatos' | 'evaluaciones' | 'capacitaciones',
    @Res() res: Response,
  ) {
    const buffer = await this.reportesService.exportarExcel(tipo);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="reporte-${tipo}-${Date.now()}.xlsx"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Get('export/pdf/candidatos')
  @ApiOperation({ summary: 'Exportar reporte de candidatos a PDF' })
  async exportPdfCandidatos(@Res() res: Response) {
    const { candidatos } = await this.reportesService.reporteCandidatos();
    const datos = candidatos.map((c) => ({
      Nombres: `${c.nombres} ${c.apellidos}`,
      Cédula: c.cedula ?? 'N/A',
      Correo: c.correo,
      Estado: c.estadoPostulacionGeneral ?? 'disponible',
      Postulaciones: c._count.postulaciones,
    }));

    const buffer = await this.reportesService.exportarPDF('Candidatos Registrados', datos);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="candidatos-${Date.now()}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
