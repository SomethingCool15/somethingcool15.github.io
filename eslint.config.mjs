import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // pre-built three.js lab, and its source (a separate Vite project)
    "public/lab/**",
    "lab/**",
    // Your Ninja Chapter's own card scripts, copied unchanged from the game
    "public/game-cards/**",
  ]),
]);

export default eslintConfig;
