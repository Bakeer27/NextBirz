import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@nextbirz/architecture",
    "@nextbirz/compatibility",
    "@nextbirz/config",
    "@nextbirz/core",
  ],
};

export default nextConfig;
