import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// base './' so the built dist/ works from any path, or even opened via file://
export default defineConfig({
  base: "./",
  plugins: [svelte()],
});
