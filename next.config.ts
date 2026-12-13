import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "250mb"
    }
  },
  serverExternalPackages: ["pdfjs-dist"]
};

export default nextConfig;
