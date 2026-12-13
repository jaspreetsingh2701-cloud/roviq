import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

// ESLint's flat-config API composes configuration objects in the order listed below.
// @eslint/js supplies the recommended rules for standard JavaScript.
export default tseslint.config(
  // Ignore generated output and dependency folders; linting these adds noise and cost.
  { ignores: ["**/node_modules/**", "**/.next/**", "**/dist/**", "**/coverage/**"] },
  js.configs.recommended,
  // Apply the recommended TypeScript rules to TypeScript source files.
  ...tseslint.configs.recommended,
  // Tell ESLint which browser and Node globals are available in this monorepo.
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  // Disable stylistic rules that conflict with Prettier; Prettier owns formatting.
  prettier,
);
