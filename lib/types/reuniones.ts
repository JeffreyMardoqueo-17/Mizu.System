export interface ReunionAttendanceDto {
  usuarioId: string;
  nombreCompleto: string;
  dui: string;
  rol: string;
  asistio: boolean;
  observacion?: string | null;
  marcadoPorUsuarioId?: string | null;
  fechaMarcado?: string | null;
}

export interface ReunionHistoryItemDto {
  id: string;
  reunionId: string;
  evento: string;
  descripcion: string;
  actorUsuarioId?: string | null;
  fechaCreacion: string;
}

export interface ReunionListItemDto {
  id: string;
  titulo: string;
  fechaReunion: string;
  horaInicio: string;
  horaFin?: string | null;
  estado: string;
  totalSocios: number;
  totalPresentes: number;
  totalAusentes: number;
  fechaCreacion: string;
  finalizadaAt?: string | null;
}

export interface ReunionDetailDto {
  id: string;
  tenantId: string;
  titulo: string;
  fechaReunion: string;
  horaInicio: string;
  horaFin?: string | null;
  estado: string;
  puntosTratar: string[];
  acuerdos: string[];
  notasSecretaria?: string | null;
  creadoPorUsuarioId?: string | null;
  iniciadaAt?: string | null;
  finalizadaAt?: string | null;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
  asistencia: ReunionAttendanceDto[];
  historial: ReunionHistoryItemDto[];
}

export interface CreateReunionRequestDto {
  titulo: string;
  fechaReunion: string;
  horaInicio: string;
  puntosTratar: string[];
}

export interface UpdateReunionRequestDto {
  titulo: string;
  fechaReunion: string;
  horaInicio: string;
  horaFin?: string | null;
  puntosTratar: string[];
}

export interface UpdateReunionAsistenciaItemDto {
  usuarioId: string;
  asistio: boolean;
  observacion?: string | null;
}

export interface UpdateReunionAsistenciaRequestDto {
  asistencias: UpdateReunionAsistenciaItemDto[];
}

export interface UpdateReunionAcuerdosRequestDto {
  acuerdos: string[];
  notasSecretaria?: string | null;
}

export interface FinalizeReunionRequestDto {
  horaFin?: string | null;
}