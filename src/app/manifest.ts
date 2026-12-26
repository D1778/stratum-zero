import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stratum Zero",
    short_name: "Stratum Zero",
    start_url: "/practice.html",
    display: "standalone",
    background_color: "#030714",
    theme_color: "#030714",
    icons: [
      { src: "/sz-192.png", sizes: "192x192", type: "image/png" },
      { src: "/sz-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
