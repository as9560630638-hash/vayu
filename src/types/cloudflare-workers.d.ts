/**
 * Ambient module declaration for Cloudflare Workers runtime bindings so Next.js
 * (`next build`) and `tsc --noEmit` pass cleanly even when `.cloudflare/types`
 * has not been generated yet (e.g. on clean CI checkouts).
 */
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
