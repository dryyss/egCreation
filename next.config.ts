import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  // Photos des modèles envoyées depuis la gestion (réduites dans le navigateur, 1,5 Mo au plus)
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
