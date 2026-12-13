import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "bitecheck",
    short_name: "bitecheck",
    description: "Calorie counter for home food — every bite, checked",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0F1514",
    theme_color: "#0F6E66",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
