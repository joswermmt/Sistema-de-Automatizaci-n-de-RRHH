import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ROL_NAMES } from './decorators/roles.decorator';
import { RegisterDto, LoginDto, AuthResponseDto } from './dto/auth.dto';
import { JwtPayload } from './decorators/current-user.decorator';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly BCRYPT_SALT_ROUNDS = 12;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  // ── Registro público (crea usuario con rol Candidato) ──────────────────────
  async register(dto: RegisterDto, ip?: string): Promise<AuthResponseDto> {
    const existing = await this.prisma.usuario.findUnique({
      where: { correo: dto.correo },
    });
    if (existing) {
      throw new ConflictException('Ya existe una cuenta con este correo electrónico');
    }

    const rolCandidato = await this.prisma.rol.findUnique({
      where: { nombre: ROL_NAMES.CANDIDATO },
    });
    if (!rolCandidato) {
      throw new NotFoundException(
        'Rol Candidato no encontrado. Contacte al administrador.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_SALT_ROUNDS);

    const usuario = await this.prisma.usuario.create({
      data: {
        nombre: dto.nombre,
        apellido: dto.apellido,
        correo: dto.correo,
        passwordHash,
        rolId: rolCandidato.id,
      },
      include: { rol: true },
    });

    // Crear perfil de candidato automáticamente
    const candidato = await this.prisma.candidato.create({
      data: {
        usuarioId: usuario.id,
        nombres: dto.nombre,
        apellidos: dto.apellido,
        correo: dto.correo,
      },
    });

    await this.auditService.log({
      usuarioId: usuario.id,
      accion: 'REGISTRO',
      entidadAfectada: 'Usuario',
      entidadId: usuario.id,
      detalle: { correo: dto.correo, rol: ROL_NAMES.CANDIDATO },
      ip,
    });

    return this.generateTokens(usuario, candidato.id);
  }

  // ── Login ──────────────────────────────────────────────────────────────────
  async login(dto: LoginDto, ip?: string): Promise<AuthResponseDto> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { correo: dto.correo },
      include: { rol: true, candidato: true },
    });

    if (!usuario || usuario.estado !== 'activo') {
      throw new UnauthorizedException('Credenciales incorrectas o cuenta inactiva');
    }

    const passwordValid = await bcrypt.compare(dto.password, usuario.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales incorrectas o cuenta inactiva');
    }

    // Actualizar último login
    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { ultimoLogin: new Date() },
    });

    await this.auditService.log({
      usuarioId: usuario.id,
      accion: 'LOGIN',
      entidadAfectada: 'Usuario',
      entidadId: usuario.id,
      ip,
    });

    return this.generateTokens(usuario, usuario.candidato?.id);
  }

  // ── Refresh Token ──────────────────────────────────────────────────────────
  async refresh(
    refreshTokenValue: string,
    ip?: string,
  ): Promise<AuthResponseDto> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshTokenValue },
      include: { usuario: { include: { rol: true, candidato: true } } },
    });

    if (!stored || stored.revocado || stored.expiraEn < new Date()) {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }

    // Revocar token anterior (rotación)
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revocado: true },
    });

    await this.auditService.log({
      usuarioId: stored.usuarioId,
      accion: 'TOKEN_REFRESH',
      entidadAfectada: 'RefreshToken',
      entidadId: stored.id,
      ip,
    });

    return this.generateTokens(
      stored.usuario,
      stored.usuario.candidato?.id,
    );
  }

  // ── Logout ─────────────────────────────────────────────────────────────────
  async logout(refreshTokenValue: string, userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { token: refreshTokenValue, usuarioId: userId },
      data: { revocado: true },
    });

    await this.auditService.log({
      usuarioId: userId,
      accion: 'LOGOUT',
      entidadAfectada: 'Usuario',
      entidadId: userId,
    });
  }

  // ── Helpers privados ───────────────────────────────────────────────────────
  private async generateTokens(
    usuario: { id: string; nombre: string; apellido: string; correo: string; rol: { nombre: string } },
    candidatoId?: string,
  ): Promise<AuthResponseDto> {
    const payload: JwtPayload = {
      sub: usuario.id,
      email: usuario.correo,
      rol: usuario.rol.nombre,
      ...(candidatoId && { candidatoId }),
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshTokenValue = uuidv4();
    const refreshExpiresInDays = 7;
    const expiraEn = new Date();
    expiraEn.setDate(expiraEn.getDate() + refreshExpiresInDays);

    await this.prisma.refreshToken.create({
      data: {
        usuarioId: usuario.id,
        token: refreshTokenValue,
        expiraEn,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        rol: usuario.rol.nombre,
        candidatoId,
      },
    };
  }
}
