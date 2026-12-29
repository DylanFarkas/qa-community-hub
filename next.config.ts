import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Nada se guarda en caché salvo que se marque con "use cache".
  // No usarlo con contenido que dependa del usuario o de sus permisos.
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
