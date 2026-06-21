import {
  IsString,
  IsOptional,
  IsDateString,
  IsEmail,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCandidatoDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80)
  nombres?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80)
  apellidos?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20)
  cedula?: string;

  @ApiPropertyOptional() @IsOptional() @IsEmail()
  correo?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200)
  direccion?: string;

  @ApiPropertyOptional() @IsOptional() @IsDateString()
  fechaNacimiento?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  experienciaLaboralResumen?: string;
}
