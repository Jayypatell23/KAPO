import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KAPO! — 3D Multiplayer Kite Flying Game",
    short_name: "KAPO!",
    description: "One Sky. Many Fighters. Only One Champion. Play 3D Gujarati Uttarayan kite battles in your browser.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#061124",
    theme_color: "#0B1D3A",
    categories: ["games", "entertainment"],
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
