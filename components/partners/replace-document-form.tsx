"use client";

import { useRef, useState } from "react";
import { Upload, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showToast } from "@/lib/hooks/use-toast";
import { partnerDocumentsService } from "@/lib/services/partner-documents.service";
import type { PartnerDocumentDto, FileUploadState } from "@/lib/types/partner-documents";

interface ReplaceDocumentFormProps {
  document: PartnerDocumentDto;
  onSuccess: () => void;
  isLoading?: boolean;
}

/**
 * Componente para reemplazar un documento existente
 * Mantiene el mismo ID pero actualiza la imagen en Cloudinary
 */
export function ReplaceDocumentForm({
  document,
  onSuccess,
  isLoading = false,
}: ReplaceDocumentFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<FileUploadState>({
    isLoading: false,
    progress: 0,
    error: null,
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validar tamaño
    const maxSizeMB = 10;
    if (file.size > maxSizeMB * 1024 * 1024) {
      setUploadState({
        isLoading: false,
        progress: 0,
        error: `El archivo no puede exceder ${maxSizeMB}MB`,
      });
      return;
    }

    // Validar extensión
    const extension = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    const allowedExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
    if (!allowedExtensions.includes(extension)) {
      setUploadState({
        isLoading: false,
        progress: 0,
        error: `Extensión no permitida. Usa: ${allowedExtensions.join(", ")}`,
      });
      return;
    }

    setSelectedFile(file);
    setUploadState({ isLoading: false, progress: 0, error: null });
  };

  const handleReplace = async () => {
    if (!selectedFile) return;

    setUploadState({ isLoading: true, progress: 0, error: null });

    try {
      await partnerDocumentsService.replaceDocument(document.id, selectedFile);

      showToast(
        "success",
        "El documento se ha actualizado exitosamente."
      );

      // Limpiar
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      onSuccess();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error al reemplazar el documento";
      setUploadState({
        isLoading: false,
        progress: 0,
        error: errorMessage,
      });
      showToast("error", errorMessage);
    }
  };

  return (
    <div className="space-y-4">
      {/* Document Preview */}
      <Card className="overflow-hidden">
        <div className="bg-gray-100 h-48 overflow-hidden">
          <img
            src={document.documentUrl}
            alt={document.documentType}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-4">
          <h4 className="font-semibold text-sm mb-2">{document.documentType}</h4>
          <p className="text-xs text-gray-600">
            Archivo actual: {document.fileName}
          </p>
          <p className="text-xs text-gray-600">
            Cargado: {new Date(document.fechaCreacion).toLocaleDateString("es-SV")}
          </p>
        </div>
      </Card>

      {/* Upload Form */}
      <Card className="p-6 border border-dashed">
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Reemplazar con Nuevo Archivo</h3>

          {/* Error Alert */}
          {uploadState.error && (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{uploadState.error}</p>
            </div>
          )}

          {/* File Input */}
          <div className="space-y-2">
            <Label htmlFor="replace-file">Selecciona nuevo archivo</Label>
            <div className="flex gap-2">
              <Input
                ref={fileInputRef}
                id="replace-file"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={uploadState.isLoading || isLoading}
                className="flex-1"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadState.isLoading || isLoading}
              >
                <Upload className="w-4 h-4" />
              </Button>
            </div>
            {selectedFile && (
              <p className="text-sm text-gray-600">
                Nuevo archivo: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)}MB)
              </p>
            )}
          </div>

          {/* Replace Button */}
          <Button
            onClick={handleReplace}
            disabled={!selectedFile || uploadState.isLoading || isLoading}
            className="w-full"
          >
            {uploadState.isLoading ? "Reemplazando..." : "Reemplazar Documento"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
