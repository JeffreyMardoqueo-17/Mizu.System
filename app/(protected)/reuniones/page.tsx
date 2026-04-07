import type { Metadata } from "next";

import { ReunionesPageClient } from "@/components/reuniones/reuniones-page-client";

export const metadata: Metadata = {
  title: "Reuniones | Mizu",
  description: "Gestion de asambleas, asistencia, acuerdos y multas por inasistencia.",
};

export default function ReunionesPage() {
  return <ReunionesPageClient />;
}