import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Emovra volunteer website. Its own Cloudflare Pages project
// (root directory: volunteer, build: npm run build, output: dist).
export default defineConfig({
  plugins: [react()],
});
