import type { Metadata } from "next";

import { ReunionDetailClient } from "@/components/reuniones/reunion-detail-client";

export const metadata: Metadata = {
  title: "Detalle de reunion | Mizu",
  description: "Control de asistencia, acuerdos y cierre de una reunion.",
};

export default function ReunionDetailPage() {
  return <ReunionDetailClient />;
}