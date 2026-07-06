import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTypescript from "eslint-config-next/typescript"

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".omo/evidence/**",
    ".omo/start-work/**",
    ".next/**",
    "coverage/**",
    "node_modules/**",
    "playwright-report/**",
    "src/generated/prisma/**",
    "test-results/**"
  ])
])
