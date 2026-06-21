import { IsIn, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePostulacionDto {
  // vacanteId viene del parámetro de ruta
}

export class UpdatePostulacionEstadoDto {
  @ApiProperty({
    example: 'EnProceso',
    enum: ['Pendiente', 'EnProceso', 'Aprobado', 'Rechazado'],
  })
  @IsIn(['Pendiente', 'EnProceso', 'Aprobado', 'Rechazado'])
  estado: string;

  @ApiPropertyOptional({ example: 'Candidato seleccionado para entrevista' })
  @IsOptional()
  @IsString()
  observacionesRRHH?: string;
}
