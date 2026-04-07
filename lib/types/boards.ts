export interface BoardListItemDto {
  id: string;
  nombre: string;
  slug: string;
  fechaInicio: string;
  fechaFin: string;
  estado: string;
  fechaCreacion: string;
}

export interface BoardMemberDto {
  usuarioId: string;
  nombreCompleto: string;
  dui: string;
  rol: string;
  fechaCreacion: string;
}

export interface BoardDetailDto {
  id: string;
  tenantId: string;
  nombre: string;
  slug: string;
  fechaInicio: string;
  fechaFin: string;
  estado: string;
  administradorResponsableId: string;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
  fechaTransicion?: string | null;
  miembros: BoardMemberDto[];
}

export interface BoardHistoryItemDto {
  id: string;
  boardId: string;
  evento: string;
  descripcion: string;
  actorUsuarioId?: string | null;
  fechaCreacion: string;
}

export interface CreateBoardRequestDto {
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  administradorResponsableId: string;
}

export interface UpdateBoardRequestDto {
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  administradorResponsableId: string;
}

export interface AddBoardMemberRequestDto {
  usuarioId: string;
  rol: string;
}
