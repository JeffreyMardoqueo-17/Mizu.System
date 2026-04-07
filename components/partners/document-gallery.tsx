"use client";

import { useState } from "react";
import {
  Download,
  Eye,
  FileImage,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { showToast } from "@/lib/hooks/use-toast";
import { partnerDocumentsService } from "@/lib/services/partner-documents.service";
import type { PartnerDocumentDto } from "@/lib/types/partner-documents";

interface DocumentGalleryProps {
  documents: PartnerDocumentDto[];
  onDelete: (documentId: string) => void;
  onReplace: (document: PartnerDocumentDto) => void;
  onRefresh: () => void;
  partnerName?: string;
  isLoading?: boolean;
}

/**
 * Componente para mostrar galería de documentos de partners
 * Permite ver, descargar, reemplazar y eliminar documentos
 */
export function DocumentGallery({
  documents,
  onDelete,
  onReplace,
  onRefresh,
  partnerName = "partner",
  isLoading = false,
}: DocumentGalleryProps) {
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleViewImage = (documentUrl: string) => {
    setImagePreviewUrl(documentUrl);
  };

  const handleClosePreview = () => {
    setImagePreviewUrl(null);
  };

  const handleDelete = async (documentId: string) => {
    setIsDeleting(true);
    try {
      await partnerDocumentsService.deleteDocument(documentId);
      showToast("success", "El documento se ha eliminado exitosamente.");
      onDelete(documentId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al eliminar";
      showToast("error", errorMessage);
    } finally {
      setIsDeleting(false);
      setDeleteDocumentId(null);
    }
  };

  const handleDownload = (documentUrl: string, fileName: string) => {
    const link = document.createElement("a");
    link.href = documentUrl;
    link.download = fileName;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const blobToDataUrl = async (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No fue posible procesar una imagen para PDF."));
      reader.readAsDataURL(blob);
    });
  };

  const getImageDimensions = async (dataUrl: string): Promise<{ width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.width, height: image.height });
      image.onerror = () => reject(new Error("No fue posible leer dimensiones de imagen."));
      image.src = dataUrl;
    });
  };

  const handleDownloadCombinedPdf = async () => {
    if (documents.length === 0) {
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const orderedDocs = [...documents].sort((a, b) => a.displayOrder - b.displayOrder);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const headerHeight = 16;
      const gap = 4;
      const slotHeight = (pageHeight - margin * 2 - headerHeight - gap * Math.max(0, orderedDocs.length - 1)) / orderedDocs.length;

      for (let index = 0; index < orderedDocs.length; index += 1) {
        const doc = orderedDocs[index];
        const response = await fetch(doc.documentUrl, { mode: "cors" });
        if (!response.ok) {
          throw new Error(`No se pudo descargar la imagen ${doc.fileName}.`);
        }

        const blob = await response.blob();
        const dataUrl = await blobToDataUrl(blob);
        const dimensions = await getImageDimensions(dataUrl);

        const contentWidth = pageWidth - margin * 2;
        const contentHeight = slotHeight;
        const ratio = Math.min(contentWidth / dimensions.width, contentHeight / dimensions.height);
        const imageWidth = dimensions.width * ratio;
        const imageHeight = dimensions.height * ratio;
        const imageX = (pageWidth - imageWidth) / 2;
        const slotY = margin + headerHeight + index * (slotHeight + gap);
        const imageY = slotY + (slotHeight - imageHeight) / 2;

        if (index === 0) {
          pdf.setFontSize(12);
          pdf.text(`Documentos de identidad - ${partnerName}`, margin, margin + 5);
        }

        pdf.setFontSize(9);
        pdf.text(`Documento ${index + 1} (${doc.documentType})`, margin, slotY - 1);
        pdf.addImage(dataUrl, "JPEG", imageX, imageY, imageWidth, imageHeight);
      }

      const safePartnerName = partnerName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .toLowerCase() || "partner";
      pdf.save(`${safePartnerName}-${orderedDocs.length}-documentos.pdf`);
      showToast("success", "PDF combinado generado correctamente.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo generar el PDF.";
      showToast("error", message);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (documents.length === 0) {
    return (
      <Card className="p-8 text-center">
        <FileImage className="w-12 h-12 mx-auto text-gray-400 mb-3" />
        <p className="text-gray-600 mb-4">No hay documentos cargados</p>
        <p className="text-sm text-gray-500">
          Carga hasta 2 documentos (DUI, Pasaporte, etc.) para verificación.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg text-foreground">Documentos Cargados ({documents.length})</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleDownloadCombinedPdf()}
            disabled={isLoading || isGeneratingPdf}
          >
            {isGeneratingPdf ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            Descargar PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {documents.map((doc) => (
          <DocumentCard
            key={doc.id}
            document={doc}
            onPreview={() => handleViewImage(doc.documentUrl)}
            onDownload={() => handleDownload(doc.documentUrl, doc.fileName)}
            onReplace={() => onReplace(doc)}
            onDelete={() => setDeleteDocumentId(doc.id)}
          />
        ))}
      </div>

      {/* Image Preview Modal */}
      {imagePreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in"
          onClick={handleClosePreview}
        >
          <div
            className="max-w-2xl w-full bg-white rounded-lg p-4 animate-in zoom-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Vista Previa</h3>
              <button
                onClick={handleClosePreview}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <img
              src={imagePreviewUrl}
              alt="Document preview"
              className="w-full h-auto rounded-md"
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDocumentId !== null}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Documento</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar este documento? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteDocumentId(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteDocumentId && handleDelete(deleteDocumentId)
              }
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Eliminando...
                </>
              ) : (
                "Eliminar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface DocumentCardProps {
  document: PartnerDocumentDto;
  onPreview: () => void;
  onDownload: () => void;
  onReplace: () => void;
  onDelete: () => void;
}

/**
 * Tarjeta individual para un documento
 */
function DocumentCard({
  document,
  onPreview,
  onDownload,
  onReplace,
  onDelete,
}: DocumentCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-SV", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  };

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      {/* Thumbnail */}
      <div className="relative bg-gray-100 h-40 overflow-hidden">
        <img
          src={document.documentUrl}
          alt={document.documentType}
          className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
          onClick={onPreview}
        />
        <div className="absolute top-2 right-2">
          <Badge variant={document.activo ? "default" : "destructive"}>
            {document.activo ? "Activo" : "Inactivo"}
          </Badge>
        </div>
      </div>

      {/* Document Info */}
      <div className="p-4 space-y-3">
        <h4 className="font-semibold text-sm mb-1 text-foreground">{document.documentType}</h4>
        <p className="text-xs text-muted-foreground mb-2 truncate">{document.fileName}</p>
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Posición: {document.displayOrder}</p>
          <p>Cargado: {formatDate(document.fechaCreacion)}</p>
          <p>Tamaño: {(document.fileSizeBytes / 1024).toFixed(2)} KB</p>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onPreview}
            className="w-full justify-start border-border/70 bg-background/70 hover:bg-accent"
            title="Ver documento"
          >
            <Eye className="w-4 h-4" /> Ver
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDownload}
            className="w-full justify-start border-border/70 bg-background/70 hover:bg-accent"
            title="Descargar"
          >
            <Download className="w-4 h-4" /> Descargar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onReplace}
            className="w-full justify-start border-primary/40 bg-primary/5 text-foreground hover:bg-primary/15"
            title="Reemplazar"
          >
            <RefreshCw className="w-4 h-4" /> Reemplazar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            className="w-full justify-start border-red-500/40 text-red-600 hover:text-red-500 hover:bg-red-500/10"
            title="Eliminar"
          >
            <Trash2 className="w-4 h-4" /> Eliminar
          </Button>
        </div>
      </div>
    </Card>
  );
}
