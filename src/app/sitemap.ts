import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SEO_PLAYBOOKS } from "@/lib/seo-catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "agentyield.vercel.app";
  const proto = host.includes("localhost") ? "http" : "https";
  const baseUrl = `${proto}://${host}`;
  const now = new Date();

  const toolPages: MetadataRoute.Sitemap = SEO_PLAYBOOKS.map((item) => ({
    url: `${baseUrl}/tools/${item.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    ...toolPages,
  ];
}
