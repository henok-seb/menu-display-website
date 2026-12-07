import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BistroFlow — QR Menu & Table Ordering",
    short_name: "BistroFlow",
    description:
      "Contactless multi-tenant QR menu, live table ordering, and kitchen management.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#0f766e",
    icons: [
      {
        src: "/seed/logo-zoma.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/seed/logo-kaffa.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
