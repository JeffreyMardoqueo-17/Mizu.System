"use client";

import { useMemo, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Crop, Loader2, Scissors } from "lucide-react";

import { Button } from "@/components/ui/button";

interface DocumentImageCropperProps {
  sourceUrl: string;
  fileName: string;
  onApply: (file: File) => void;
  onKeepOriginal: () => void;
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No fue posible abrir la imagen para recortar."));
    image.src = url;
  });
}

async function getCroppedFile(imageSrc: string, crop: Area, originalFileName: string): Promise<File> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No fue posible inicializar el recorte.");
  }

  canvas.width = crop.width;
  canvas.height = crop.height;

  context.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height,
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.92);
  });

  if (!blob) {
    throw new Error("No fue posible generar el archivo recortado.");
  }

  const safeName = originalFileName.replace(/\.[^.]+$/, "");
  return new File([blob], `${safeName}-recorte.jpg`, { type: "image/jpeg" });
}

export function DocumentImageCropper({
  sourceUrl,
  fileName,
  onApply,
  onKeepOriginal,
}: DocumentImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1.2);
  const [cropAreaPixels, setCropAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const suggestedAspect = useMemo(() => 1.58, []);

  const handleApplyCrop = async () => {
    if (!cropAreaPixels) {
      return;
    }

    setIsProcessing(true);
    try {
      const croppedFile = await getCroppedFile(sourceUrl, cropAreaPixels, fileName);
      onApply(croppedFile);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-3 rounded-md border border-border bg-muted/20 p-3">
      <p className="text-sm font-medium text-foreground">Sugerencia de recorte</p>
      <p className="text-xs text-muted-foreground">
        Ajusta para centrar el documento de identidad antes de subirlo.
      </p>

      <div className="relative h-64 overflow-hidden rounded-md border border-border bg-black/70">
        <Cropper
          image={sourceUrl}
          crop={crop}
          zoom={zoom}
          aspect={suggestedAspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, croppedAreaPixelsValue) => setCropAreaPixels(croppedAreaPixelsValue)}
          showGrid={false}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="crop-zoom" className="text-xs text-muted-foreground">Zoom del recorte</label>
        <input
          id="crop-zoom"
          type="range"
          min={1}
          max={3}
          step={0.1}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="w-full"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={onKeepOriginal} disabled={isProcessing}>
          <Crop className="size-4" />
          Usar original
        </Button>
        <Button type="button" onClick={() => void handleApplyCrop()} disabled={isProcessing || !cropAreaPixels}>
          {isProcessing ? <Loader2 className="size-4 animate-spin" /> : <Scissors className="size-4" />}
          Aplicar recorte
        </Button>
      </div>
    </div>
  );
}
