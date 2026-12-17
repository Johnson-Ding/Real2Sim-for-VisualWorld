import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  preview: { host: "127.0.0.1", port: 5292, strictPort: true }, server: { host: "127.0.0.1", port: 5292, strictPort: true,
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/honey-core/**"],
    },
  },
  plugins: [react(), tailwindcss()],
});
