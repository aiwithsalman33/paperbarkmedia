import type { NextConfig } from 'next';

// Sent with every page, so the site is protected behind any proxy (Dokploy's Traefik, Nginx, or none).
// nginx/security-headers.conf holds the same list for the images Nginx serves itself; tests/headers.test.ts keeps them equal.
export const securityHeaders = [
  { key: 'Strict-Transport-Security', value: "max-age=31536000; includeSubDomains" },
  { key: 'X-Frame-Options', value: "SAMEORIGIN" },
  { key: 'X-Content-Type-Options', value: "nosniff" },
  { key: 'Referrer-Policy', value: "strict-origin-when-cross-origin" },
  { key: 'Permissions-Policy', value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com https://connect.facebook.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com https://www.google-analytics.com https://www.googletagmanager.com https://www.facebook.com; font-src 'self'; media-src 'self' https:; connect-src 'self' https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com; frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com https://open.spotify.com https://embed.music.apple.com https://w.soundcloud.com https://music.amazon.in https://www.jiosaavn.com https://www.google.com https://maps.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests" },
];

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
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: {
    // Uploads are served from our own origin; only YouTube thumbnails are remote.
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com' }],
    qualities: [60, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default config;
