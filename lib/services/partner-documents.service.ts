/**
 * Servicio para gestión de documentos de partners
 * Coordina llamadas a API para operaciones CRUD de documentos
 */

import { ApiClientError } from "@/lib/api/client";
import type {
  PartnerDocumentDto,
  PartnerDocumentsListDto,
  PartnerDocumentUploadResponseDto,
  PartnerDocumentDeleteResponseDto,
  UpdatePartnerDocumentRequestDto,
  DocumentType,
  DocumentDisplayOrder,
} from "@/lib/types/partner-documents";

function getApiBase(): string {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const shouldUseLocalProxy =
    typeof window !== "undefined" && window.location.hostname === "localhost";

  if (shouldUseLocalProxy) {
    return "/api-proxy/partners";
  }

  return `${configuredBaseUrl}/partners`;
}

/**
 * Servicio para operaciones de documentos de partners
 */
class PartnerDocumentsService {
  /**
   * Obtiene todos los documentos de un socio específico.
   * Solo retorna documentos activos (no eliminados).
   *
   * @param partnerId - ID del socio/usuario
   * @returns Lista de documentos del socio
   * @throws {ApiClientError} Si el usuario no existe o no tiene permiso
   */
  async getDocumentsByPartnerId(partnerId: string): Promise<PartnerDocumentsListDto> {
    const response = await fetch(`${getApiBase()}/${partnerId}/documents`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Obtiene un documento específico por su ID.
   *
   * @param documentId - ID del documento
   * @returns Documento encontrado
   * @throws {ApiClientError} Si el documento no existe
   */
  async getDocumentById(documentId: string): Promise<PartnerDocumentDto> {
    const response = await fetch(`${getApiBase()}/documents/${documentId}`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Carga un nuevo documento para un socio.
   * Máximo 2 documentos por usuario.
   *
   * @param partnerId - ID del socio
   * @param archivo - Archivo a cargar
   * @param tipoDocumento - Tipo de documento (DUI, Pasaporte, etc.)
   * @param orden - Orden de visualización (1 o 2)
   * @returns Documento creado
   * @throws {ApiClientError} Si hay error de validación o límite excedido
   */
  async uploadDocument(
    partnerId: string,
    archivo: File,
    tipoDocumento: DocumentType,
    orden: DocumentDisplayOrder
  ): Promise<PartnerDocumentUploadResponseDto> {
    const formData = new FormData();
    formData.append("archivo", archivo);
    formData.append("tipoDocumento", tipoDocumento);
    formData.append("orden", orden.toString());

    const response = await fetch(`${getApiBase()}/${partnerId}/documents`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Reemplaza la imagen de un documento existente.
   * Mantiene el mismo ID y solo actualiza la imagen en Cloudinary.
   *
   * @param documentId - ID del documento a reemplazar
   * @param archivoNuevo - Nuevo archivo
   * @returns Documento actualizado con nueva URL
   * @throws {ApiClientError} Si el documento no existe o hay error en cargar
   */
  async replaceDocument(
    documentId: string,
    archivoNuevo: File
  ): Promise<PartnerDocumentUploadResponseDto> {
    const formData = new FormData();
    formData.append("archivoNuevo", archivoNuevo);

    const response = await fetch(`${getApiBase()}/documents/${documentId}/replace`, {
      method: "PUT",
      credentials: "include",
      body: formData,
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Actualiza información de un documento (tipo, orden) sin cambiar imagen.
   *
   * @param documentId - ID del documento
   * @param dto - Datos a actualizar
   * @returns Documento actualizado
   * @throws {ApiClientError} Si hay error de validación
   */
  async updateDocument(
    documentId: string,
    dto: UpdatePartnerDocumentRequestDto
  ): Promise<PartnerDocumentDto> {
    const response = await fetch(`${getApiBase()}/documents/${documentId}`, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dto),
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Elimina un documento de forma lógica (soft delete).
   * También lo elimina de Cloudinary.
   *
   * @param documentId - ID del documento a eliminar
   * @returns Confirmación de eliminación
   * @throws {ApiClientError} Si el documento no existe
   */
  async deleteDocument(documentId: string): Promise<PartnerDocumentDeleteResponseDto> {
    const response = await fetch(`${getApiBase()}/documents/${documentId}`, {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return this.handleError(response);
    }

    return response.json();
  }

  /**
   * Maneja errores de respuesta HTTP
   */
  private async handleError(response: Response): Promise<never> {
    let errorMessage = `HTTP ${response.status}: Error`;
    let errorTitle = "Error";

    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorMessage;
      errorTitle = errorData.title || errorTitle;
    } catch (e) {
      // Si no es JSON, usar el status
      errorMessage = response.statusText || errorMessage;
    }

    throw new ApiClientError({
      code: "API_ERROR",
      message: errorMessage,
      statusCode: response.status,
      details: { title: errorTitle },
    });
  }
}

// Exportar instancia singleton
export const partnerDocumentsService = new PartnerDocumentsService();
