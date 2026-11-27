import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { securityHeaders } from '../next.config';

// The app sends these on every page. Caddy serves uploaded images itself, so it must add the same ones there
// (all except Content-Security-Policy, which only matters for pages).
it('Caddy sends the same security headers as the app', () => {
  const caddy = readFileSync('caddy/Caddyfile', 'utf8');
  for (const h of securityHeaders.filter((x) => x.key !== 'Content-Security-Policy')) expect(caddy).toContain(`${h.key} "${h.value}"`);
});
