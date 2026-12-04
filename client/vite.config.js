import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Sand Trading Management",
        short_name: "Sand Trading",
        description: "Business management for Sand Trading",
        theme_color: "#0f172a",
        background_color: "#f3f6fb",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api(?:\/|$)/]
      }
    })
  ],
  server: {
    port: 5173
  }
});
