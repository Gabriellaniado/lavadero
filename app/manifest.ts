import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lavadero",
    short_name: "Lavadero",
    description: "Gestión de pedidos y cobros para lavaderos de ropa",
    start_url: "/pedidos",
    display: "standalone",
    background_color: "#e8f6f5",
    theme_color: "#0f3d46",
    icons: [
      {
        src: "/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
  };
}
