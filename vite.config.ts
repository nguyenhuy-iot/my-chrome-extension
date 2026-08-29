import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { crx } from "@crxjs/vite-plugin";
import fs from "node:fs";

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf-8"));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), crx({ manifest })],
});
