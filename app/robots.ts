import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://www.classicdelight.in";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/blog/admin"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
