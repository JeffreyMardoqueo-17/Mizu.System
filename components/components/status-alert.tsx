import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type * as React from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type StatusType = "success" | "error" | "warning" | "info";

type StatusAlertProps = {
  type: StatusType;
  message: string;
  className?: string;
};

const styleByType: Record<
  StatusType,
  {
    icon: React.ComponentType<{ className?: string }>;
    className: string;
    variant?: "default" | "destructive";
  }
> = {
  success: {
    icon: CheckCircle2,
    className: "border-primary/20 bg-primary/10 text-primary dark:text-brand-300",
    variant: "default",
  },
  error: {
    icon: AlertCircle,
    className: "border-destructive/35 bg-destructive/10",
    variant: "destructive",
  },
  warning: {
    icon: AlertTriangle,
    className: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    variant: "default",
  },
  info: {
    icon: Info,
    className: "border-brand-500/20 bg-brand-500/10 text-brand-700 dark:text-brand-300",
    variant: "default",
  },
};

export function StatusAlert({ type, message, className }: StatusAlertProps) {
  const config = styleByType[type];
  const Icon = config.icon;

  return (
    <Alert variant={config.variant} className={cn("rounded-2xl", config.className, className)}>
      <Icon className="size-4" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
