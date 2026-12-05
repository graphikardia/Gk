import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GK — Geetha Gokula P", short_name: "GK", start_url: "/", display: "standalone",
    background_color: "#f2ece1", theme_color: "#f2ece1",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
