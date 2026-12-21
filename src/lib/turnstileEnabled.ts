/** True when Turnstile is enabled for this build (site key present). */
export function isTurnstileEnabled(): boolean {
  const key = (import.meta as ImportMeta & { env: { VITE_TURNSTILE_SITE_KEY?: string } })
    .env.VITE_TURNSTILE_SITE_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}
