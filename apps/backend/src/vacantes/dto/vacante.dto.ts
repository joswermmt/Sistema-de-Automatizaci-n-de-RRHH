import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  IsDateString,
  IsIn,
  Min,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateVacanteDto {
  @ApiProperty({ example: 'Operador de Molino' })
  @IsString() @MinLength(3) @MaxLength(150)
  titulo: string;

  @ApiProperty({ example: 'Se requiere operador para turno nocturno...' })
  @IsString() @MinLength(10)
  descripcion: string;

  @ApiProperty()
  @IsString()
  departamentoId: string;

  @ApiProperty()
  @IsString()
  puestoId: string;

  @ApiPropertyOptional({ example: 'Bachiller técnico o universitario' })
  @IsOptional() @IsString()
  requisitosAcademicos?: string;

  @ApiPropertyOptional({ example: '2 años en producción industrial' })
  @IsOptional() @IsString()
  experienciaRequerida?: string;

  @ApiPropertyOptional({ type: [String], example: ['Trabajo en equipo', 'Seguridad industrial'] })
  @IsOptional() @IsArray() @IsString({ each: true })
  habilidadesRequeridas?: string[];

  @ApiPropertyOptional({ example: 'San Pedro de Macorís' })
  @IsOptional() @IsString()
  ubicacion?: string;

  @ApiPropertyOptional({ example: 35000 })
  @IsOptional() @IsNumber() @Min(0)
  salarioOfrecido?: number;

  @ApiPropertyOptional({ example: '2026-07-31T23:59:00Z' })
  @IsOptional() @IsDateString()
  fechaCierre?: string;
}

export class UpdateVacanteDto extends PartialType(CreateVacanteDto) {
  @ApiPropertyOptional({ example: 'abierta', enum: ['abierta', 'cerrada', 'pausada'] })
  @IsOptional() @IsIn(['abierta', 'cerrada', 'pausada'])
  estado?: string;
}

export class CreateCriterioDto {
  @ApiProperty({ example: 'habilidad', enum: ['academico', 'experiencia', 'habilidad', 'certificacion'] })
  @IsIn(['academico', 'experiencia', 'habilidad', 'certificacion'])
  tipo: string;

  @ApiProperty({ example: 'Manejo de montacargas' })
  @IsString() @MinLength(1)
  valorEsperado: string;

  @ApiPropertyOptional({ example: 0.8, description: 'Peso del criterio entre 0 y 1' })
  @IsOptional() @IsNumber() @Min(0)
  peso?: number;
}
