import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Disable Turbopack for production builds — use the stable webpack compiler */
  turbopack: undefined,
};

export default nextConfig;

