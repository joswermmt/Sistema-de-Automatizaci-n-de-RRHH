import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Juan', description: 'Nombre del usuario' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  nombre: string;

  @ApiProperty({ example: 'Pérez', description: 'Apellido del usuario' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  apellido: string;

  @ApiProperty({ example: 'juan.perez@email.com' })
  @IsEmail({}, { message: 'Correo electrónico no válido' })
  correo: string;

  @ApiProperty({
    example: 'Seguro123!',
    description:
      'Mínimo 8 caracteres, al menos una mayúscula, una minúscula, un número y un carácter especial',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/, {
    message:
      'La contraseña debe tener al menos una mayúscula, una minúscula, un número y un carácter especial',
  })
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'juan.perez@email.com' })
  @IsEmail({}, { message: 'Correo electrónico no válido' })
  correo: string;

  @ApiProperty({ example: 'Seguro123!' })
  @IsString()
  @MinLength(1)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token obtenido en el login' })
  @IsString()
  refreshToken: string;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  usuario: {
    id: string;
    nombre: string;
    apellido: string;
    correo: string;
    rol: string;
    candidatoId?: string;
  };
}
