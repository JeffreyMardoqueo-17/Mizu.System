"use client";

import { toast } from "sonner";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastOptions {
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const toastMessages = {
  success: {
    title: "Éxito",
    getMessage: (description?: string) => description || "Operación completada exitosamente",
  },
  error: {
    title: "Error",
    getMessage: (description?: string) => description || "Ha ocurrido un error. Por favor intenta de nuevo",
  },
  warning: {
    title: "Advertencia",
    getMessage: (description?: string) => description || "Precaución: revisa la información antes de continuar",
  },
  info: {
    title: "Información",
    getMessage: (description?: string) => description || "Información relevante",
  },
};

export function toastPromise<T>(
  promise: Promise<T>,
  messages: {
    loading?: string;
    success?: string;
    error?: string;
  }
): void {
  toast.promise(promise, {
    loading: messages.loading || "Procesando...",
    success: messages.success || "Operación completada",
    error: messages.error || "Error en la operación",
  });
}

export function showToast(type: ToastType, message?: string, options?: ToastOptions): void {
  const { title, getMessage } = toastMessages[type];
  
  switch (type) {
    case "success":
      toast.success(title, {
        description: getMessage(message),
        ...options,
      });
      break;
    case "error":
      toast.error(title, {
        description: getMessage(message),
        ...options,
      });
      break;
    case "warning":
      toast.warning(title, {
        description: getMessage(message),
        ...options,
      });
      break;
    case "info":
      toast(title, {
        description: getMessage(message),
        ...options,
      });
      break;
  }
}

export function dismissToast(id?: string): void {
  if (id) {
    toast.dismiss(id);
  } else {
    toast.dismiss();
  }
}
