import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Proxy API calls to the backend during development
  async rewrites() {
    return [];
  },
};

export default nextConfig;
