import type { Metadata } from "next";

import "./globals.css";

import { ThemeProvider } from "@/components/theme-provider";
import { FloatingToaster } from "@/components/components/floating-toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/lib/hooks/toast-context";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Mizu - Sistema de Gestion de Agua",
    template: "%s | Mizu",
  },
  description: "Sistema integral para la gestion de proyectos de agua y monitoreo de sensores en tiempo real.",
  keywords: [
    "gestion de agua",
    "proyectos hidricos",
    "monitoreo de sensores",
    "infraestructura de agua",
    "software agua",
    "SaaS",
  ],
  authors: [{ name: "Mizu" }],
  creator: "Mizu",
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: BASE_URL,
    siteName: "Mizu",
    title: "Mizu - Sistema de Gestion de Agua",
    description: "Sistema integral para la gestion de proyectos de agua y monitoreo de sensores.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mizu - Sistema de Gestion de Agua",
    description: "Sistema integral para la gestion de proyectos de agua y monitoreo de sensores.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className="h-full font-sans antialiased">
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>
            <ToastProvider>
              {children}
              <FloatingToaster />
            </ToastProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
