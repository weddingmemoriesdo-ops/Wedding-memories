import type { Metadata, Viewport } from "next";
import { Nunito_Sans } from "next/font/google";
import "./globals.css";

// Tipografías oficiales:
//  - Nunito Sans Bold: navegación, textos, botones e interfaz. Licencia OFL, servida por next/font.
//  - Times New Roman MT para títulos: fuente de Monotype. Se usa la instalada en el dispositivo
//    (macOS, iOS, Windows). Para servirla como webfont hace falta una licencia web de Monotype:
//    al tenerla, colocar los .woff2 en /public/fonts y descomentar @font-face en globals.css.
const sans = Nunito_Sans({ subsets: ["latin"], weight: ["700"], style: ["normal", "italic"], variable: "--font-nunito-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Wedding Memories — A digital home for your wedding memories", template: "%s · Wedding Memories" },
  description:
    "Contenido digital vertical, natural y dinámico para bodas en República Dominicana y destination weddings. Complementamos la fotografía y videografía tradicional.",
  openGraph: { siteName: "Wedding Memories", locale: "es_DO", type: "website" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
