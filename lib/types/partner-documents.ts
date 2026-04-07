/**
 * Tipos e interfaces para documentos de partners
 * Define estructuras para manejo de documentos de identidad (DUI, Pasaporte, etc.)
 */

/**
 * Representa un documento de partner en respuesta del servidor
 */
export interface PartnerDocumentDto {
  id: string;
  usuarioId: string;
  documentUrl: string;
  documentType: string;
  fileName: string;
  fileSizeBytes: number;
  displayOrder: number;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

/**
 * Lista de documentos con información de cuenta
 */
export interface PartnerDocumentsListDto {
  usuarioId: string;
  documents: PartnerDocumentDto[];
  totalCount: number;
  activeCount: number;
}

/**
 * Respuesta de carga exitosa de documento
 */
export interface PartnerDocumentUploadResponseDto {
  document: PartnerDocumentDto;
  message: string;
}

/**
 * Respuesta de eliminación de documento
 */
export interface PartnerDocumentDeleteResponseDto {
  documentId: string;
  message: string;
}

/**
 * Tipos de documentos permitidos
 */
export type DocumentType = "DUI" | "Pasaporte" | "Cédula" | "Licencia";

/**
 * Orden de visualización (1 o 2)
 */
export type DocumentDisplayOrder = 1 | 2;

/**
 * Errores posibles en operaciones de documentos
 */
export interface DocumentError {
  status: number;
  title: string;
  detail: string;
}

/**
 * Estado de carga de archivo
 */
export interface FileUploadState {
  isLoading: boolean;
  progress: number;
  error: string | null;
}

/**
 * DTO para actualizar metadatos de un documento
 */
export interface UpdatePartnerDocumentRequestDto {
  documentType?: DocumentType;
  displayOrder?: DocumentDisplayOrder;
}

/**
 * Configuración de validación de archivos
 */
export const DOCUMENT_CONFIG = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_DOCUMENTS: 2,
  ALLOWED_TYPES: ["DUI", "Pasaporte", "Cédula", "Licencia"] as const,
  ALLOWED_EXTENSIONS: [".jpg", ".jpeg", ".png", ".gif", ".webp"] as const,
} as const;
