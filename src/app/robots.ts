import type { MetadataRoute } from "next";

/** Keep crawlers out of auth and admin surfaces. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/admin", "/api", "/account"],
    },
  };
}
