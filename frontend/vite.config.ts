import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// NOTE: React Compiler is intentionally not wired in here. It's still an
// experimental Babel plugin and adds real build fragility for what a
// university prototype gains from it. To enable it later:
//   bun add -d babel-plugin-react-compiler
//   then pass babel: { plugins: [["babel-plugin-react-compiler", {}]] }
//   to the react() call below.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
