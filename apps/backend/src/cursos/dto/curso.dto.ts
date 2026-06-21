import {
  IsString,
  IsOptional,
  IsNumber,
  IsIn,
  Min,
  Max,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateCursoDto {
  @ApiProperty({ example: 'Inducción General Molinos del Higuamo' })
  @IsString() @MinLength(3)
  nombre: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 8 }) @IsOptional() @IsNumber() @Min(0)
  duracionHoras?: number;

  @ApiPropertyOptional({ example: 'virtual', enum: ['virtual', 'presencial', 'mixto'] })
  @IsOptional() @IsIn(['virtual', 'presencial', 'mixto'])
  modalidad?: string;

  @ApiPropertyOptional({ enum: ['capacitacion', 'induccion'] })
  @IsOptional() @IsIn(['capacitacion', 'induccion'])
  tipo?: string;

  @ApiPropertyOptional({ description: 'ID del puesto para asignación automática' })
  @IsOptional() @IsString()
  puestoObjetivoId?: string;
}

export class UpdateCursoDto extends PartialType(CreateCursoDto) {
  @ApiPropertyOptional({ enum: ['activo', 'inactivo'] })
  @IsOptional() @IsIn(['activo', 'inactivo'])
  estado?: string;
}

export class CreateMaterialDto {
  @ApiProperty({ example: 'Bienvenida institucional' })
  @IsString() @MinLength(3)
  titulo: string;

  @ApiProperty({ enum: ['video', 'pdf', 'presentacion', 'texto'] })
  @IsIn(['video', 'pdf', 'presentacion', 'texto'])
  tipo: string;

  @ApiProperty({ example: 'https://www.youtube.com/watch?v=...' })
  @IsString()
  url: string;

  @ApiPropertyOptional({ example: 0 }) @IsOptional() @IsNumber() @Min(0)
  orden?: number;

  @ApiPropertyOptional({ example: 300, description: 'Duración en segundos (solo video)' })
  @IsOptional() @IsNumber() @Min(0)
  duracion?: number;
}

export class InscribirCursoDto {
  @ApiPropertyOptional() @IsOptional() @IsString()
  candidatoId?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  empleadoId?: string;
}

export class ActualizarProgresoDto {
  @ApiProperty({ example: 'mat_id_123', description: 'ID del material completado' })
  @IsString()
  materialId: string;

  @ApiProperty({ example: true })
  completado: boolean;
}
