import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { securityHeaders } from '../next.config';

// The app sends these on every page (needed behind Dokploy's Traefik); Nginx adds the same ones to the images it serves directly.
it('the app, Nginx and Caddy send the same security headers', () => {
  const nginx = [...readFileSync('nginx/security-headers.conf', 'utf8').matchAll(/add_header (\S+) "(.+)" always;/g)].map((m) => [m[1], m[2]]);
  expect(nginx).toEqual(securityHeaders.map((h) => [h.key, h.value]));
  // Caddy serves only images itself, so it carries every header except the page-only Content-Security-Policy.
  const caddy = readFileSync('caddy/Caddyfile', 'utf8');
  for (const h of securityHeaders.filter((x) => x.key !== 'Content-Security-Policy')) expect(caddy).toContain(`${h.key} "${h.value}"`);
});
