import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const ROL_NAMES = {
  ADMINISTRADOR: 'Administrador',
  SOPORTE_TECNICO: 'SoporteTecnico',
  EMPLEADO: 'Empleado',
  CANDIDATO: 'Candidato',
} as const;

export type RolName = (typeof ROL_NAMES)[keyof typeof ROL_NAMES];

export const Roles = (...roles: RolName[]) => SetMetadata(ROLES_KEY, roles);
