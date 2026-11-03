import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const domainImports = [
  "react",
  "react/**",
  "react-dom",
  "react-dom/**",
  "next",
  "next/**",
  "recharts",
  "recharts/**",
  "radix-ui",
  "html-to-image",
  "jspdf",
  "**/application/**",
  "**/infrastructure/**",
  "**/presentation/**",
  "**/config/**",
  "@/shared/components/**",
  "**/components/**",
];
const featureImports = ["@/features/**", "**/features/**"];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/features/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: domainImports,
              message:
                "Domain must depend only on pure domain code, not frameworks or outer layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/*/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/infrastructure/**",
                "**/presentation/**",
                "**/config/**",
              ],
              message:
                "Application must depend on domain contracts, not concrete adapters or UI.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: featureImports,
              message: "Shared code must not depend on a feature.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/shared/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [...domainImports, ...featureImports],
              message:
                "Shared domain must stay framework-independent and must not depend on features or UI.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "next-env.d.ts", "tmp/**"]),
]);
