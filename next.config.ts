import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sólo afecta a `next dev`: permite probar la app desde el celular en la red local.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
