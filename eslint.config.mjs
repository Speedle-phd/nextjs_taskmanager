import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next 16+ ships native flat configs; wrapping them in FlatCompat breaks.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // React Compiler rules new in eslint-plugin-react-hooks 7 (via eslint-config-next 16).
    // Warnings until the existing findings are refactored; then make them errors again.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/error-boundaries": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/immutability": "warn",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "src/app/generated/**", ".github/modernize/**"]),
]);
