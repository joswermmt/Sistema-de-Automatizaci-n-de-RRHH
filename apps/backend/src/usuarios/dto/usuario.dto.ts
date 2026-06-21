import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsIn,
  IsOptional,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateUsuarioDto {
  @ApiProperty({ example: 'María' })
  @IsString() @MinLength(2) @MaxLength(60)
  nombre: string;

  @ApiProperty({ example: 'González' })
  @IsString() @MinLength(2) @MaxLength(60)
  apellido: string;

  @ApiProperty({ example: 'maria@molinos.com' })
  @IsEmail()
  correo: string;

  @ApiProperty({ example: 'Seguro123!' })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/, {
    message: 'Contraseña debe tener mayúscula, minúscula, número y carácter especial',
  })
  password: string;

  @ApiProperty({
    example: 'Administrador',
    enum: ['Administrador', 'SoporteTecnico', 'Empleado', 'Candidato'],
  })
  @IsIn(['Administrador', 'SoporteTecnico', 'Empleado', 'Candidato'])
  rol: string;
}

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {
  @ApiPropertyOptional({ example: 'activo', enum: ['activo', 'inactivo'] })
  @IsOptional()
  @IsIn(['activo', 'inactivo'])
  estado?: string;
}
