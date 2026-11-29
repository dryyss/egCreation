import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/stripe";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/gestion", "/mon-espace", "/atelier", "/paiement", "/auth", "/api"] },
    sitemap: `${appBaseUrl()}/sitemap.xml`,
  };
}
