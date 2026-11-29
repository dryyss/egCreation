import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/stripe";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/conseil", "/mariage", "/retouches", "/mentions-legales", "/cgv", "/confidentialite"].map((path) => ({
    url: appBaseUrl() + path,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
