import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";


export const metadata: Metadata = {
  title: "Demo Barbería",
  description: "Sistema de Administración — Demo Barbería. Elegancia y tradición barbera.",
  keywords: ["barbería", "Demo", "corte", "barba", "punto de venta"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body
        className="antialiased"
        style={{
          backgroundColor: "#0a0a0a",
          color: "var(--text-primary)",
          fontFamily: "var(--font-inter, Inter, sans-serif)",
          display: "flex",
          height: "100vh",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* Fondo tenue de Demo Barbería para toda la aplicación */}
        <div
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "none",
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              opacity: 0.14,
              filter: "brightness(0.65) contrast(1.1) saturate(0.85)",
              transform: "scale(1.02)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse at 50% 30%, rgba(201,169,110,0.03) 0%, rgba(10,10,10,0.65) 50%, rgba(10,10,10,0.94) 100%)",
            }}
          />
        </div>

        <Sidebar />
        <main
          className="flex-1 overflow-y-auto"
          style={{
            position: "relative",
            zIndex: 1,
            padding: "2rem",
            background: "transparent",
          }}
        >
          {children}
        </main>
      </body>
    </html>
  );
}
