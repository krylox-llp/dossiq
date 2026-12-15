/**
 * The site's public origin, for canonical links, the sitemap and social
 * previews. Set NEXT_PUBLIC_SITE_URL in production; on Vercel the production
 * domain is used when it isn't set, and localhost in development.
 */
export function siteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return new URL(configured);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}

/** Public pages: open to everyone, crawlable and listed in the sitemap. */
export const PUBLIC_MARKETING_PATHS = ["/", "/security"] as const;
