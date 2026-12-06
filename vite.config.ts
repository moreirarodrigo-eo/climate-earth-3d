import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/climate-earth-3d/",
  plugins: [react()],
  resolve: {
    dedupe: ["three"]
  }
});