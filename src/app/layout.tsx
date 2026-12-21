import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ediles-popayan-2026.vercel.app"),
  title: "Cartilla · I Congreso de Ediles de Popayán 2026",
  description: "Memoria académica interactiva del I Congreso de Ediles de Popayán 2026: ocho módulos y 32 horas de formación para las Juntas Administradoras Locales, en un libro que se hojea.",
  openGraph: {
    title: "La cartilla de los ediles de Popayán",
    description: "Ocho módulos, 32 horas y cuatro jornadas del I Congreso de Ediles, en un libro que se hojea.",
    images: ["/og.jpg"],
    locale: "es_CO",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#101a4a", width: "device-width", initialScale: 1 };

// La transición de entrada solo aparece en las tres primeras visitas (contador en localStorage) y nunca con movimiento reducido.
const arranque = `(function(){var d=document.documentElement;d.classList.add('js');try{var r=matchMedia('(prefers-reduced-motion: reduce)').matches;var n=+(localStorage.getItem('ediles:visitas')||0);if(!r&&n<3){d.dataset.intro='si';}localStorage.setItem('ediles:visitas',String(n+1));}catch(e){}setTimeout(function(){d.classList.add('listo');if(d.dataset.intro==='si'){d.dataset.intro='no';window.dispatchEvent(new Event('intro:sale'));}},5000)})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/CabinetGrotesk-Variable.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/Satoshi-Variable.woff2" as="font" type="font/woff2" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: arranque }} />
      </head>
      <body>
        <a className="saltar" href="#contenido">Saltar a la cartilla</a>
        {children}
      </body>
    </html>
  );
}
