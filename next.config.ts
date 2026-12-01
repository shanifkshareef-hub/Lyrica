import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Build the whole site as plain HTML files in out/, so it can be hosted anywhere
  // and every page can be saved for offline use.
  output: 'export',
};

export default nextConfig;
