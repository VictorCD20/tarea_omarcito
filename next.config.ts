import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite"],
  // Permite probar la app en desarrollo desde http://127.0.0.1:<puerto>
  // (algunos navegadores de automatización no resuelven "localhost").
  allowedDevOrigins: ["127.0.0.1", "localhost", "10.3.0.112"],
};

export default nextConfig;
