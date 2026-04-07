export interface MeterDto {
  id: string;
  tenantId: string;
  usuarioId: string;
  niu: number;
  numeroMedidor: number;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export interface MeterListResponseDto {
  usuarioId: string;
  niu: number;
  items: MeterDto[];
  total: number;
  totalActivos: number;
  permitirMultiplesContadores: boolean;
  maximoContadoresPorUsuario: number;
  maximoActivosPermitidos: number;
  excedeReglaActivos: boolean;
  puedeAgregarOtro: boolean;
}

export interface MeterRuleConflictItemDto {
  usuarioId: string;
  nombre: string;
  apellido: string;
  correo: string;
  totalActivos: number;
  numerosMedidoresActivos: number[];
}

export interface MeterRuleConflictReportDto {
  reglaMultiplesActiva: boolean;
  maximoActivosPermitidos: number;
  usuariosEnConflicto: MeterRuleConflictItemDto[];
  totalUsuariosEnConflicto: number;
}

export interface MeterNextNumberResponseDto {
  usuarioId: string;
  niu: number;
  nextNumber: number;
}

export interface MeterAssignRequestDto {
  usuarioId: string;
}

export interface MeterAssignResponseDto {
  meter: MeterDto;
  message: string;
}

export interface MeterStatusUpdateRequestDto {
  activo: boolean;
}

export interface MeterStatusResponseDto {
  meter: MeterDto;
  message: string;
}
