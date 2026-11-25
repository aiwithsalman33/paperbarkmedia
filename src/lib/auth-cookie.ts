// Kept apart from auth.ts so src/proxy.ts can import it without loading the database.
export const secureCookies = () => (process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? '').startsWith('https://');
export const COOKIE_NAME = `${secureCookies() ? '__Secure-' : ''}pbm.session`;
