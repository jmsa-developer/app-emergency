import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Alerta Sismo Venezuela | Registro de Afectados y Desaparecidos",
  description:
    "Plataforma de coordinación de emergencia para registrar, buscar y reportar personas desaparecidas, afectadas o trasladadas tras el sismo en Venezuela. Información en tiempo real.",
  keywords: [
    "sismo venezuela",
    "desaparecidos",
    "emergencia",
    "afectados",
    "refugios",
    "ayuda",
    "terremoto",
  ],
  authors: [{ name: "Equipo de Emergencia Venezuela" }],
  robots: "index, follow",
  openGraph: {
    title: "Alerta Sismo Venezuela | Registro de Afectados",
    description:
      "Plataforma de coordinación de emergencia. Reporta o busca personas afectadas por el sismo.",
    type: "website",
    locale: "es_VE",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <Navbar />
          <main id="main-content" role="main">
            {children}
          </main>
          <footer className="site-footer" role="contentinfo">
            <p className="footer-text">
              Sistema de emergencia activado · Datos en tiempo real vía Supabase · 
              Para emergencias médicas llame al <strong>911</strong>
            </p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
