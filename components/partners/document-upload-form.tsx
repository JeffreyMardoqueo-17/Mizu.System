"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { showToast } from "@/lib/hooks/use-toast";
import { partnerDocumentsService } from "@/lib/services/partner-documents.service";
import { DocumentImageCropper } from "./document-image-cropper";
import type {
  DocumentType,
  DocumentDisplayOrder,
  FileUploadState,
} from "@/lib/types/partner-documents";

interface DocumentUploadFormProps {
  partnerId: string;
  onSuccess: () => void;
  isLoading?: boolean;
}

/**
 * Componente para cargar un nuevo documento
 * Incluye validación de archivo, tipo de documento y orden
 */
export function DocumentUploadForm({
  partnerId,
  onSuccess,
  isLoading = false,
}: DocumentUploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalFileName, setOriginalFileName] = useState<string>("");
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [documentType, setDocumentType] = useState<DocumentType>("DUI");
  const [displayOrder, setDisplayOrder] = useState<DocumentDisplayOrder>(1);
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

    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }

    const sourceUrl = URL.createObjectURL(file);
    setCropSourceUrl(sourceUrl);
    setOriginalFileName(file.name);
    setSelectedFile(file);
    setUploadState({ isLoading: false, progress: 0, error: null });
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploadState({ isLoading: true, progress: 0, error: null });

    try {
      await partnerDocumentsService.uploadDocument(
        partnerId,
        selectedFile,
        documentType,
        displayOrder
      );

      showToast(
        "success",
        "El documento se ha cargado exitosamente."
      );

      // Limpiar formulario
      setSelectedFile(null);
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
      setCropSourceUrl(null);
      setOriginalFileName("");
      setDocumentType("DUI");
      setDisplayOrder(1);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      onSuccess();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error al cargar el documento";
      setUploadState({
        isLoading: false,
        progress: 0,
        error: errorMessage,
      });
      showToast("error", errorMessage);
    }
  }; 

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  return (
    <div className="space-y-4">
      <Card className="p-6 border border-dashed">
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Cargar Nuevo Documento</h3>

          {/* Error Alert */}
          {uploadState.error && (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{uploadState.error}</p>
            </div>
          )}

          {/* Document Type Select */}
          <div className="space-y-2">
            <Label htmlFor="document-type">Tipo de Documento</Label>
            <Select
              value={documentType}
              onValueChange={(value) => setDocumentType(value as DocumentType)}
              disabled={uploadState.isLoading || isLoading}
            >
              <SelectTrigger id="document-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DUI">DUI</SelectItem>
                <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                <SelectItem value="Cédula">Cédula</SelectItem>
                <SelectItem value="Licencia">Licencia de Conducir</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Display Order Select */}
          <div className="space-y-2">
            <Label htmlFor="display-order">Posición</Label>
            <Select
              value={displayOrder.toString()}
              onValueChange={(value) =>
                setDisplayOrder(parseInt(value) as DocumentDisplayOrder)
              }
              disabled={uploadState.isLoading || isLoading}
            >
              <SelectTrigger id="display-order">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Posición 1</SelectItem>
                <SelectItem value="2">Posición 2</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* File Input */}
          <div className="space-y-2">
            <Label htmlFor="file-upload">Selecciona un archivo</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                ref={fileInputRef}
                id="file-upload"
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
                Archivo: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)}MB)
              </p>
            )}
          </div>

          {cropSourceUrl ? (
            <DocumentImageCropper
              sourceUrl={cropSourceUrl}
              fileName={originalFileName || "documento"}
              onKeepOriginal={() => {
                showToast("info", "Se usara la imagen original.");
              }}
              onApply={(croppedFile) => {
                setSelectedFile(croppedFile);
                showToast("success", "Recorte aplicado. Se cargara el archivo ajustado.");
              }}
            />
          ) : null}

          {/* Upload Help Text */}
          <div className="text-xs text-gray-500 border-t pt-3">
            <p>✓ Formatos: JPG, PNG, GIF, WebP</p>
            <p>✓ Tamaño máximo: 10MB</p>
            <p>✓ Máximo 2 documentos por usuario</p>
          </div>

          {/* Upload Button */}
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploadState.isLoading || isLoading}
            className="w-full"
          >
            {uploadState.isLoading ? "Cargando..." : "Cargar Documento"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
