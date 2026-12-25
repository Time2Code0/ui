import { env } from "@/env";
import { siteConfig } from "@/lib/config";

export const baseUrl =
  env.NODE_ENV === "development" ? "http://localhost:3000" : siteConfig.url;
