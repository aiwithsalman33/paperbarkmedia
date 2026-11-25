import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Send title and description in the first HTML for everyone, not only for known crawlers.
  htmlLimitedBots: /.*/,
  // The image library loads native files at run time, which tracing cannot see.
  outputFileTracingIncludes: { '/*': ['./node_modules/sharp/**/*', './node_modules/@img/**/*'] },
  // Images may be 10 MB; leave room for the rest of the form so large files are never cut short.
  experimental: { proxyClientMaxBodySize: '12mb' },
  serverExternalPackages: ['sharp', '@prisma/client', '@prisma/adapter-pg'],
  images: {
    // Uploads are served from our own origin; only YouTube thumbnails are remote.
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com' }],
    qualities: [60, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default config;
