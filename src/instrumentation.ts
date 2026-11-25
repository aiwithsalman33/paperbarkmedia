// Runs once when the server starts: retries Google Sheet rows that failed to send.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { retryPending } = await import('./lib/sheets');
    setInterval(() => retryPending().catch((e) => console.error('Sheet retry failed:', e)), 10 * 60_000).unref();
  }
}
