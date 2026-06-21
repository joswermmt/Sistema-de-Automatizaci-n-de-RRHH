import {
  Controller,
  Get,
  Patch,
  Param,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NotificacionesService } from './notificaciones.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, ROL_NAMES } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';

class BroadcastDto {
  @ApiProperty({ type: [String] })
  @IsArray() @IsString({ each: true })
  usuarioIds: string[];

  @ApiProperty() @IsString() titulo: string;
  @ApiProperty() @IsString() mensaje: string;
}

@ApiTags('Notificaciones')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notificacionesService: NotificacionesService) {}

  @Get()
  @ApiOperation({ summary: 'Ver mis notificaciones' })
  findMias(@CurrentUser() user: JwtPayload) {
    return this.notificacionesService.findMias(user.sub);
  }

  @Get('no-leidas/count')
  @ApiOperation({ summary: 'Cantidad de notificaciones no leídas' })
  async countNoLeidas(@CurrentUser() user: JwtPayload) {
    const count = await this.notificacionesService.countNoLeidas(user.sub);
    return { count };
  }

  @Patch(':id/leido')
  @ApiOperation({ summary: 'Marcar notificación como leída' })
  marcarLeida(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.notificacionesService.marcarLeida(id, user.sub);
  }

  @Patch('todas/leidas')
  @ApiOperation({ summary: 'Marcar todas mis notificaciones como leídas' })
  marcarTodasLeidas(@CurrentUser() user: JwtPayload) {
    return this.notificacionesService.marcarTodasLeidas(user.sub);
  }

  @Roles(ROL_NAMES.ADMINISTRADOR)
  @Post('broadcast')
  @ApiOperation({ summary: 'Enviar notificación masiva (Admin)' })
  broadcast(@Body() dto: BroadcastDto) {
    return this.notificacionesService.broadcast(
      dto.usuarioIds,
      dto.titulo,
      dto.mensaje,
    );
  }
}
