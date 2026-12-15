import type { MetadataRoute } from "next";
import { PUBLIC_MARKETING_PATHS, siteUrl } from "./siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_MARKETING_PATHS.map((path) => ({
    url: new URL(path, siteUrl()).toString(),
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
