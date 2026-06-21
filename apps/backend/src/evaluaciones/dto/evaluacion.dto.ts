import {
  IsString, IsNumber, IsOptional, IsIn, IsArray, IsBoolean,
  Min, Max, MinLength, ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateOpcionDto {
  @ApiProperty({ example: 'La respuesta correcta' })
  @IsString() @MinLength(1)
  texto: string;

  @ApiProperty({ example: true, description: '¿Es la opción correcta?' })
  @IsBoolean()
  esCorrecta: boolean;

  @ApiPropertyOptional({ example: 0 }) @IsOptional() @IsNumber() @Min(0)
  orden?: number;
}

export class CreatePreguntaDto {
  @ApiProperty({ example: '¿Cuál es el objetivo principal de la inducción?' })
  @IsString() @MinLength(5)
  enunciado: string;

  @ApiProperty({ enum: ['seleccion_multiple', 'verdadero_falso'] })
  @IsIn(['seleccion_multiple', 'verdadero_falso'])
  tipo: string;

  @ApiPropertyOptional({ example: 1 }) @IsOptional() @IsNumber() @Min(0)
  puntaje?: number;

  @ApiPropertyOptional({ example: 0 }) @IsOptional() @IsNumber() @Min(0)
  orden?: number;

  @ApiProperty({ type: [CreateOpcionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOpcionDto)
  opciones: CreateOpcionDto[];
}

export class CreateEvaluacionDto {
  @ApiProperty({ example: 'Evaluación de Inducción General' })
  @IsString() @MinLength(3)
  titulo: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 70, description: 'Puntaje mínimo para aprobar (0-100)' })
  @IsOptional() @IsNumber() @Min(0) @Max(100)
  puntuacionMinimaAprobacion?: number;

  @ApiPropertyOptional({ example: 60, description: 'Tiempo límite en minutos (null = sin límite)' })
  @IsOptional() @IsNumber() @Min(1)
  tiempoLimiteMinutos?: number;

  @ApiPropertyOptional() @IsOptional() @IsString()
  cursoId?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  vacanteId?: string;
}

export class UpdateEvaluacionDto extends PartialType(CreateEvaluacionDto) {
  @ApiPropertyOptional({ enum: ['activo', 'inactivo'] })
  @IsOptional() @IsIn(['activo', 'inactivo'])
  estado?: string;
}

export class ResponderPreguntaDto {
  @ApiProperty({ description: 'ID de la pregunta' })
  @IsString()
  preguntaId: string;

  @ApiProperty({ description: 'ID de la opción seleccionada' })
  @IsString()
  opcionSeleccionadaId: string;
}

export class FinalizarIntentoDto {
  // Puede incluir las respuestas finales o ir en blanco si se responde sobre la marcha
  @ApiPropertyOptional({ type: [ResponderPreguntaDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ResponderPreguntaDto)
  respuestas?: ResponderPreguntaDto[];
}
