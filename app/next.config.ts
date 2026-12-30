import type { NextConfig } from "next";

const config: NextConfig = { devIndicators: false, // La copia del Editor no tiene sus propios módulos: comprobar.mjs le dice dónde están.
  turbopack: { root: process.env.ORG_MODULOS ?? __dirname }, allowedDevOrigins: ["127.0.0.1", "localhost"],
  // La Bandeja ahora es parte de Hoy; los enlaces viejos siguen abriendo su borrador.
  redirects: async () => [{ source: "/bandeja", destination: "/", permanent: false }] };

export default config;
