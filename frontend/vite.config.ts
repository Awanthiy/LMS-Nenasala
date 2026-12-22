import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Uploaded photos and PDFs live on the backend. This lets the page open them.
  server: { proxy: { "/uploads": "http://localhost:5000" } },
});
