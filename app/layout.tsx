import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lavadero",
  description: "Gestión de pedidos y cobros para lavaderos de ropa",
};

export const viewport: Viewport = {
  themeColor: "#0b2a30",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={jetbrainsMono.variable}>
      <body className="min-h-screen bg-fondo font-mono text-tinta antialiased">
        {children}
      </body>
    </html>
  );
}
