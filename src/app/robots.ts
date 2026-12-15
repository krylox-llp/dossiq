import type { MetadataRoute } from "next";
import { siteUrl } from "./siteUrl";

/** The marketing pages are crawlable; the app itself sits behind sign-in. */
const PRIVATE_PATHS = ["/dashboard", "/dossiers", "/trash", "/admin", "/login", "/auth"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
