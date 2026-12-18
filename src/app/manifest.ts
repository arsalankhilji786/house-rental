import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Basjao — Property for Rent in Pakistan",
    short_name: "Basjao",
    description:
      "Find houses, apartments, shops and offices for rent across Pakistan. Compare rent, deposit and advance on Basjao.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#16a34a",
    icons: [
      { src: "/basjao-social-icon.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
  };
}
