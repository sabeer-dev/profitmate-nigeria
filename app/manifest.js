export const dynamic = "force-static";

export default function manifest() {
  return {
    id: "./",
    name: "Business Record",
    short_name: "Biz Record",
    description:
      "Calculate profit, save business records and track expenses in Naira.",
    start_url: "./",
    scope: "./",
    display: "standalone",
    display_override: ["standalone"],
    orientation: "portrait-primary",
    background_color: "#F0F8FF",
    theme_color: "#2699E6",
    icons: [
      {
        src: "./icons/business-record-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "./icons/business-record-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "./icons/business-record-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
