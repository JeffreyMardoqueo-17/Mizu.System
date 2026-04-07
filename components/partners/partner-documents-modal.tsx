"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { showToast } from "@/lib/hooks/use-toast";
import { partnerDocumentsService } from "@/lib/services/partner-documents.service";
import type {
  PartnerDocumentsListDto,
  PartnerDocumentDto,
} from "@/lib/types/partner-documents";
import { DocumentUploadForm } from "./document-upload-form";
import { DocumentGallery } from "./document-gallery";
import { ReplaceDocumentForm } from "./replace-document-form";

interface PartnerDocumentsModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  partnerId: string;
  partnerName?: string;
}

/**
 * Modal principal para gestión de documentos de partners
 * Contiene tabs para:
 * - Ver documentos (galería)
 * - Cargar nuevo documento
 * - Reemplazar documento existente
 */
export function PartnerDocumentsModal({
  isOpen,
  onOpenChange,
  partnerId,
  partnerName = "Socio",
}: PartnerDocumentsModalProps) {
  const [documentsList, setDocumentsList] = useState<PartnerDocumentsListDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("gallery");
  const [documentToReplace, setDocumentToReplace] = useState<PartnerDocumentDto | null>(null);
  const loadingRef = useRef(false);

  // Cargar documentos cuando se abre el modal
  useEffect(() => {
    if (isOpen && !loadingRef.current) {
      loadDocuments();
    }
  }, [isOpen]);

  const loadDocuments = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setIsLoading(true);

    try {
      const data = await partnerDocumentsService.getDocumentsByPartnerId(partnerId);
      setDocumentsList(data);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al cargar documentos";
      showToast("error", errorMessage);
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  };

  const handleUploadSuccess = () => {
    loadingRef.current = false;
    loadDocuments();
    setActiveTab("gallery");
  };

  const handleDeleteSuccess = (documentId: string) => {
    if (documentsList) {
      setDocumentsList({
        ...documentsList,
        documents: documentsList.documents.filter((d) => d.id !== documentId),
        totalCount: documentsList.totalCount - 1,
        activeCount: documentsList.activeCount - 1,
      });
    }
  };

  const handleReplaceClick = (document: PartnerDocumentDto) => {
    setDocumentToReplace(document);
    setActiveTab("replace");
  };

  const handleReplaceSuccess = () => {
    setDocumentToReplace(null);
    loadingRef.current = false;
    loadDocuments();
    setActiveTab("gallery");
  };

  const handleOpenChange = (open: boolean) => {
    onOpenChange(open);
    if (!open) {
      setActiveTab("gallery");
      setDocumentToReplace(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileUp className="w-5 h-5" />
            Documentos de {partnerName}
          </DialogTitle>
          <DialogDescription>
            Carga, visualiza y administra documentos de identidad (máximo 2 por socio)
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="gallery">
                Documentos
                {documentsList && documentsList.totalCount > 0 && (
                  <span className="ms-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-blue-600 rounded-full">
                    {documentsList.totalCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="upload">Cargar</TabsTrigger>
              <TabsTrigger value="replace" disabled={!documentToReplace}>
                Reemplazar
              </TabsTrigger>
            </TabsList>

            {/* Gallery Tab */}
            <TabsContent value="gallery" className="space-y-4">
              {documentsList && (
                <DocumentGallery
                  documents={documentsList.documents}
                  onDelete={handleDeleteSuccess}
                  onReplace={handleReplaceClick}
                  onRefresh={() => {
                    loadingRef.current = false;
                    loadDocuments();
                  }}
                  isLoading={isLoading}
                />
              )}
            </TabsContent>

            {/* Upload Tab */}
            <TabsContent value="upload" className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                {documentsList && documentsList.totalCount >= 2
                  ? "Máximo de documentos alcanzado. Reemplaza o elimina uno existente."
                  : "Carga un nuevo documento de identidad"}
              </p>
              <DocumentUploadForm
                partnerId={partnerId}
                onSuccess={handleUploadSuccess}
                isLoading={isLoading}
              />
            </TabsContent>

            {/* Replace Tab */}
            {documentToReplace && (
              <TabsContent value="replace" className="space-y-4">
                <ReplaceDocumentForm
                  document={documentToReplace}
                  onSuccess={handleReplaceSuccess}
                  isLoading={isLoading}
                />
              </TabsContent>
            )}
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
