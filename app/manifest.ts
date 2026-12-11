import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "マネメモ",
    short_name: "マネメモ",
    description: "マネメモ - お金の記録と予算管理アプリ",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#3B5BDB",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    share_target: {
      action: "/transactions/import/share",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        files: [{
          name: "csv",
          accept: [".csv", "text/csv", "application/csv", "text/plain", "text/comma-separated-values", "application/vnd.ms-excel"],
        }],
      },
    },
  };
}
