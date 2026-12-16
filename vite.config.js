import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Capacitor serves the built app from ./dist as a local file:// / https://
// asset bundle inside the native webview, so a relative base is required.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
  },
});
