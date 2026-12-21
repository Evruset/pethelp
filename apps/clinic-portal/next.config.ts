import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.VETHELP_NEXT_DIST_DIR || '.next',
  devIndicators: process.env.VETHELP_ALLOW_DEV_SESSION === 'true' ? false : undefined,
  poweredByHeader: false,
  turbopack: {
    root: path.resolve(process.cwd(), '../..'),
  },
};

export default nextConfig;
