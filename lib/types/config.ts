export interface ConsumoTramoDto {
  desdeM3: number;
  hastaM3: number | null;
  cargo: number;
  modoCobro: "fijo_por_rango" | "por_m3";
}

export interface TenantConfigDto {
  id: string;
  tenantId: string;
  moneda: string;
  limiteConsumoFijo: number;
  precioConsumoFijo: number;
  limiteConsumoExtra1: number;
  cargoExtra1: number;
  limiteConsumoExtra2: number;
  cargoExtra2: number;
  limiteConsumoExtra3: number;
  cargoExtra3: number;
  cargoExcesoMayor: number;
  tramosConsumo: ConsumoTramoDto[];
  multaRetraso: number;
  multaNoAsistirReunion: number;
  multaNoAsistirTrabajo: number;
  permitirMultiplesContadores: boolean;
  maximoContadoresPorUsuario: number;
}

export interface UpdateTenantConfigDto {
  moneda: string;
  limiteConsumoFijo: number;
  precioConsumoFijo: number;
  limiteConsumoExtra1: number;
  cargoExtra1: number;
  limiteConsumoExtra2: number;
  cargoExtra2: number;
  limiteConsumoExtra3: number;
  cargoExtra3: number;
  cargoExcesoMayor: number;
  tramosConsumo: ConsumoTramoDto[];
  multaRetraso: number;
  multaNoAsistirReunion: number;
  multaNoAsistirTrabajo: number;
  permitirMultiplesContadores: boolean;
  maximoContadoresPorUsuario: number;
}
