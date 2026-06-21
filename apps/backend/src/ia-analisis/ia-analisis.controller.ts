import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import * as path from 'path';
import * as fs from 'fs';
import { IaAnalisisService } from './ia-analisis.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { diskStorage } from 'multer';
import { v4 as uuidv4 } from 'uuid';

class DecisionAdminDto {
  @ApiProperty({ enum: ['Aprobado', 'Rechazado', 'Pendiente'] })
  @IsIn(['Aprobado', 'Rechazado', 'Pendiente'])
  decision: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  observaciones?: string;
}

class AnalizarDocumentoDto {
  @ApiPropertyOptional() @IsOptional() @IsString()
  vacanteId?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  postulacionId?: string;
}

// Configurar storage para multer (local)
const multerStorage = diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(process.cwd(), 'uploads', 'documentos');
    fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

@ApiTags('Análisis IA')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class IaAnalisisController {
  constructor(
    private readonly iaAnalisisService: IaAnalisisService,
    private readonly prisma: PrismaService,
  ) {}

  // ── Subir documento del candidato ──────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Post('candidatos/:candidatoId/documentos')
  @UseInterceptors(FileInterceptor('archivo', { storage: multerStorage }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        archivo: { type: 'string', format: 'binary' },
        tipo: { type: 'string', enum: ['CV', 'Cedula', 'Certificado', 'Titulo', 'ConstanciaLaboral', 'Otro'] },
      },
    },
  })
  @ApiOperation({ summary: 'Subir documento de candidato' })
  async uploadDocumento(
    @Param('candidatoId') candidatoId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: /^(application\/pdf|image\/(jpeg|png|webp))$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body('tipo') tipo: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const validTipos = ['CV', 'Cedula', 'Certificado', 'Titulo', 'ConstanciaLaboral', 'Otro'];
    if (!validTipos.includes(tipo)) {
      throw new BadRequestException(`Tipo de documento inválido. Válidos: ${validTipos.join(', ')}`);
    }

    const documento = await this.prisma.documentoCandidato.create({
      data: {
        candidatoId,
        tipo,
        storagePath: file.path,
        nombreArchivo: file.originalname,
        mimeType: file.mimetype,
        tamanioBytes: file.size,
      },
    });

    return {
      message: 'Documento subido exitosamente',
      documento: {
        id: documento.id,
        tipo: documento.tipo,
        nombreArchivo: documento.nombreArchivo,
        fechaCarga: documento.fechaCarga,
      },
    };
  }

  // ── Listar documentos de candidato ────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Get('candidatos/:candidatoId/documentos')
  @ApiOperation({ summary: 'Listar documentos de candidato' })
  async listDocumentos(@Param('candidatoId') candidatoId: string) {
    return this.prisma.documentoCandidato.findMany({
      where: { candidatoId },
      orderBy: { fechaCarga: 'desc' },
    });
  }

  // ── Encolar análisis de CV (CU-16) ─────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Post('candidatos/:candidatoId/documentos/:docId/analizar')
  @ApiOperation({
    summary:
      'Encolar análisis IA de CV (no bloqueante — responde inmediatamente con analisisId)',
  })
  encolarAnalisis(
    @Param('candidatoId') candidatoId: string,
    @Param('docId') docId: string,
    @Body() dto: AnalizarDocumentoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.iaAnalisisService.encolarAnalisis(
      candidatoId,
      docId,
      dto.vacanteId,
      dto.postulacionId,
      user.sub,
    );
  }

  // ── Estado del job de análisis ─────────────────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR, ROL_NAMES.CANDIDATO)
  @Get('analisis/:analisisId/estado')
  @ApiOperation({ summary: 'Consultar estado del análisis IA (CU-18)' })
  getEstado(@Param('analisisId') analisisId: string) {
    return this.iaAnalisisService.getEstadoJob(analisisId);
  }

  // ── Resultado de análisis por postulación ──────────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get('postulaciones/:postulacionId/analisis')
  @ApiOperation({ summary: 'Ver análisis IA de una postulación (Admin)' })
  getByPostulacion(@Param('postulacionId') postulacionId: string) {
    return this.iaAnalisisService.getByPostulacion(postulacionId);
  }

  // ── Ranking de candidatos para vacante (CU-20) ────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Get('vacantes/:vacanteId/ranking')
  @ApiOperation({ summary: 'Ranking de candidatos por compatibilidad IA (CU-20)' })
  getRanking(@Param('vacanteId') vacanteId: string) {
    return this.iaAnalisisService.getRankingVacante(vacanteId);
  }

  // ── Aprobar/rechazar recomendación IA (CU-21) ─────────────────────────────
  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Patch('analisis/:analisisId/decision')
  @ApiOperation({ summary: 'Aprobar o rechazar recomendación IA (CU-21)' })
  decisionAdmin(
    @Param('analisisId') analisisId: string,
    @Body() dto: DecisionAdminDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.iaAnalisisService.decisionAdmin(
      analisisId,
      dto.decision,
      dto.observaciones,
      user.sub,
    );
  }
}
