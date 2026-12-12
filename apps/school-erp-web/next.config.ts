import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@shivvilon/ui', '@shivvilon/api-client', '@shivvilon/validation', '@shivvilon/shared-types'],
};

export default nextConfig;
