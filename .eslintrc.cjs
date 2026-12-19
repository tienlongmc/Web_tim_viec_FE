/**
 * ESLint: `npm run lint` (không cho phép cảnh báo).
 * Khu quản trị là code cũ dùng nhiều `any`: tạm nới 2 luật ở đó (ghi trong GO-LIVE-FE-REPORT.md),
 * code mới phải sạch hoàn toàn.
 */
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parser: "@typescript-eslint/parser",
  parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
  plugins: ["@typescript-eslint", "react-hooks"],
  extends: ["eslint:recommended", "plugin:@typescript-eslint/recommended", "plugin:react-hooks/recommended"],
  ignorePatterns: ["dist", "node_modules", "*.cjs", "scripts", "vite.config.ts"],
  rules: {
    // không để lọt console.log (dễ lộ dữ liệu) - chỉ cho warn / error
    "no-console": ["error", { allow: ["warn", "error"] }],
    "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
    "@typescript-eslint/no-explicit-any": "error",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
  },
  overrides: [
    {
      files: ["src/pages/admin/**", "src/components/admin/**", "src/components/client/data-table/**", "src/components/share/access.tsx", "src/redux/slice/*Slide.ts"],
      rules: {
        "@typescript-eslint/no-explicit-any": "off",
        "react-hooks/exhaustive-deps": "off",
        // tham số callback không dùng (render: (dom, entity, index...)) là vô hại
        "@typescript-eslint/no-unused-vars": ["error", { args: "none", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
      },
    },
    {
      files: ["src/**/*.test.ts", "src/**/*.test.tsx", "src/test/**"],
      env: { node: true },
      rules: { "@typescript-eslint/no-explicit-any": "off" },
    },
  ],
};
