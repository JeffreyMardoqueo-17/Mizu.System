import type { Metadata } from "next";
import { Geist, Geist_Mono, Figtree } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/lib/hooks/toast-context";
import { FloatingToaster } from "@/components/components/floating-toaster";

const figtree = Figtree({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Mizu — Sistema de Gestión de Agua",
    template: "%s | Mizu",
  },
  description: "Sistema integral para la gestión de proyectos de agua y monitoreo de sensores en tiempo real.",
  keywords: [
    "gestión de agua",
    "proyectos hídricos",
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
    title: "Mizu — Sistema de Gestión de Agua",
    description: "Sistema integral para la gestión de proyectos de agua y monitoreo de sensores.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mizu — Sistema de Gestión de Agua",
    description: "Sistema integral para la gestión de proyectos de agua y monitoreo de sensores.",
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
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", figtree.variable)}
    >
      <body className="min-h-full flex flex-col">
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
