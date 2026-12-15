import type { Metadata } from "next";

/** Served by app/opengraph-image.tsx. */
const PREVIEW_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Dossiq: draft, review and compile CTD dossiers with AI" };

/**
 * Canonical link and social previews for a public page. Next.js replaces a
 * parent's openGraph and twitter objects rather than merging them, so every
 * page sets the whole of each here.
 */
export function socialMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Dossiq", locale: "en_GB", title, description, url: path, images: [PREVIEW_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [PREVIEW_IMAGE] },
  };
}
